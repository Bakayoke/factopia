import path from 'node:path'
import { fileURLToPath } from 'node:url'
import express from 'express'
import { createServer } from 'node:http'
import { Server } from 'socket.io'
import cors from 'cors'
import {
  allRooms,
  createRoom,
  disconnectSocket,
  getBinding,
  getRoom,
  hydrateRooms,
  joinRoom,
  leaveRoom,
  liveActivity,
  onQuestionTimeout,
  onRevealTimeout,
  pruneIdleRooms,
  reconnectSocket,
  setQuestionCount,
  setHostPlaying,
  setAdvanceMode,
  setLanguage,
  setCategoryPack,
  setPersistHook,
  setRoomChangedHook,
  setPublicLobby,
  listPublicLobbies,
  startGame,
  submitAnswer,
  voteNextPack,
  nextQuestion,
  endGame,
  rematch,
  toPublicRoom,
  setRoomTitle,
  setCustomQuestions,
  setTeamMode,
  setPlayerTeam,
} from './rooms.js'
import { allPasses, restorePasses, setPassPersistHook } from './premium.js'
import { weekThemePack } from './packs.js'
import { buildSnapshot, flushPersist, initPersist, loadSnapshot, persistDiagnostics, scheduleSave } from './persist.js'
import { funnelSnapshot, publicActivity, trackFunnel, type FunnelEvent } from './metrics.js'
import {
  adminTokenOk,
  getStatsSnapshot,
  initStats,
  renderStatsHtml,
} from './stats.js'
import { sessionTokenFor } from './sessionTokens.js'
import { createBootRecovery } from './bootRecovery.js'
import { getRoom as getRoomForRecovery, hydrateRooms as hydrateForRecovery } from './rooms.js'
import { hardenSocket, installProcessGuards } from './socketGuard.js'

installProcessGuards()

const recoverFromSnapshot = createBootRecovery({
  load: loadSnapshot,
  getRoom: getRoomForRecovery,
  hydrate: hydrateForRecovery,
})

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const PORT = Number(process.env.PORT) || 3001

const defaultOrigins = [
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'https://factopia.linus-stenvi.workers.dev',
  'https://factopia.net',
  'https://www.factopia.net',
]

const corsOrigins = (process.env.CORS_ORIGIN ?? '')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean)

const allowedOrigins = [...new Set([...defaultOrigins, ...corsOrigins])]

const app = express()
app.use(
  cors({
    origin: allowedOrigins,
    credentials: true,
  }),
)

app.use(express.json())

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    name: 'factopia',
    free: true,
    persist: persistDiagnostics(),
  })
})

app.get('/api/lobbies', (req, res) => {
  const lang = req.query.lang === 'en' ? 'en' : req.query.lang === 'sv' ? 'sv' : null
  const lobbies = listPublicLobbies({ language: lang, limit: 24 })
  const live = liveActivity()
  res.json({
    lobbies,
    onlineRooms: lobbies.length,
    weekThemePack: weekThemePack(),
    activity: publicActivity(live),
  })
})

app.post('/api/metrics', (req, res) => {
  const event = String(req.body?.event ?? '') as FunnelEvent
  const meta = typeof req.body?.meta === 'string' ? req.body.meta : undefined
  trackFunnel(event, meta)
  res.json({ ok: true })
})

app.get('/api/metrics', (_req, res) => {
  res.json(funnelSnapshot())
})

app.get('/api/admin/stats', async (req, res) => {
  const token =
    (typeof req.query.token === 'string' && req.query.token) ||
    (typeof req.headers['x-admin-token'] === 'string' && req.headers['x-admin-token']) ||
    (req.headers.authorization?.startsWith('Bearer ')
      ? req.headers.authorization.slice(7)
      : null)
  if (!adminTokenOk(token)) {
    res.status(401).json({ error: 'Unauthorized' })
    return
  }
  if (!process.env.ADMIN_STATS_TOKEN?.trim()) {
    res.status(503).json({ error: 'ADMIN_STATS_TOKEN not configured' })
    return
  }
  const snap = await getStatsSnapshot()
  const wantsHtml =
    req.query.format === 'html' ||
    (typeof req.headers.accept === 'string' && req.headers.accept.includes('text/html'))
  if (wantsHtml) {
    res.type('html').send(renderStatsHtml(snap))
    return
  }
  res.json(snap)
})

// Serve built client when present (Railway all-in-one). Cloudflare can host UI separately.
const clientDist = path.join(__dirname, '../client/dist')
app.use(express.static(clientDist))
app.get('/{*splat}', (req, res, next) => {
  if (req.path.startsWith('/api') || req.path.startsWith('/socket.io')) return next()
  res.sendFile(path.join(clientDist, 'index.html'), (err) => {
    if (err) next()
  })
})

const httpServer = createServer(app)
const io = new Server(httpServer, {
  cors: {
    origin: allowedOrigins,
    methods: ['GET', 'POST'],
    credentials: true,
  },
  pingInterval: 15_000,
  pingTimeout: 25_000,
  connectTimeout: 30_000,
})

function leaveSocketRooms(socket: { leave: (room: string) => void }, codes: Array<string | undefined>) {
  for (const code of codes) {
    if (code) socket.leave(code)
  }
}

function broadcastRoom(roomCode: string) {
  const room = getRoom(roomCode)
  if (!room) return
  const sockets = io.sockets.adapter.rooms.get(roomCode)
  if (!sockets) return
  for (const socketId of sockets) {
    const binding = getBinding(socketId)
    const socket = io.sockets.sockets.get(socketId)
    // Only deliver to sockets whose binding matches this room (prevents stale dual-join UI yank)
    if (socket && binding && binding.code === roomCode) {
      socket.emit('room', toPublicRoom(room, binding.playerId))
    }
  }
}

setRoomChangedHook((room) => broadcastRoom(room.code))

io.on('connection', (socket) => {
  hardenSocket(socket)

  socket.on('create', ({ name, questionCount, hostPlays, advanceMode, language, partyToken }, ack) => {
    try {
      const { room, playerId, leftCode } = createRoom(
        name,
        questionCount,
        socket.id,
        hostPlays !== false,
        advanceMode === 'manual' ? 'manual' : 'auto',
        language === 'en' ? 'en' : 'sv',
        typeof partyToken === 'string' ? partyToken : null,
      )
      leaveSocketRooms(socket, [leftCode])
      if (leftCode) broadcastRoom(leftCode)
      socket.join(room.code)
      const payload = { playerId, room: toPublicRoom(room, playerId) }
      ack?.({ ...payload, sessionToken: sessionTokenFor(room, playerId) })
      socket.emit('room', payload.room)
    } catch {
      ack?.({ error: 'Kunde inte skapa spel' })
    }
  })

  socket.on('setRoomTitle', ({ title }, ack) => {
    const binding = getBinding(socket.id)
    if (!binding) return ack?.({ error: 'Inte ansluten' })
    const result = setRoomTitle(binding.code, binding.playerId, String(title ?? ''))
    if ('error' in result) return ack?.({ error: result.error })
    ack?.({ ok: true })
    broadcastRoom(result.code)
  })

  socket.on('setCustomQuestions', ({ questions }, ack) => {
    const binding = getBinding(socket.id)
    if (!binding) return ack?.({ error: 'Inte ansluten' })
    const result = setCustomQuestions(binding.code, binding.playerId, Array.isArray(questions) ? questions : [])
    if ('error' in result) return ack?.({ error: result.error })
    ack?.({ ok: true })
    broadcastRoom(result.code)
  })

  socket.on('setTeamMode', ({ enabled }, ack) => {
    const binding = getBinding(socket.id)
    if (!binding) return ack?.({ error: 'Inte ansluten' })
    const result = setTeamMode(binding.code, binding.playerId, Boolean(enabled))
    if ('error' in result) return ack?.({ error: result.error })
    ack?.({ ok: true })
    broadcastRoom(result.code)
  })

  socket.on('setPlayerTeam', ({ targetPlayerId, teamId }, ack) => {
    const binding = getBinding(socket.id)
    if (!binding) return ack?.({ error: 'Inte ansluten' })
    const tid = teamId === 'a' || teamId === 'b' ? teamId : null
    const result = setPlayerTeam(binding.code, binding.playerId, String(targetPlayerId ?? ''), tid)
    if ('error' in result) return ack?.({ error: result.error })
    ack?.({ ok: true })
    broadcastRoom(result.code)
  })

  socket.on('reaction', ({ emoji }, ack) => {
    const binding = getBinding(socket.id)
    if (!binding) return ack?.({ error: 'Inte ansluten' })
    const room = getRoom(binding.code)
    if (!room) return ack?.({ error: 'Rummet finns inte' })
    const player = room.players.find((p) => p.id === binding.playerId)
    if (!player) return ack?.({ error: 'Inte i rummet' })
    const safe = String(emoji ?? '').slice(0, 8)
    if (!safe) return ack?.({ error: 'Ogiltig reaktion' })
    io.to(binding.code).emit('reaction', {
      emoji: safe,
      from: player.name,
      at: Date.now(),
    })
    ack?.({ ok: true })
  })

  socket.on('join', async ({ code, name }, ack) => {
    let result = joinRoom(code, name, socket.id)
    if ('error' in result && (await recoverFromSnapshot(code))) {
      result = joinRoom(code, name, socket.id)
    }
    if ('error' in result) {
      if (result.code === 'ROOM_FULL' && result.roomCode) {
        trackFunnel('room_full', result.roomCode)
        trackFunnel('waitlist_join', result.roomCode)
        broadcastRoom(result.roomCode)
      }
      ack?.({
        error: result.error,
        code: result.code,
        roomCode: result.roomCode,
        waitlistCount: result.waitlistCount,
      })
      return
    }
    leaveSocketRooms(socket, [result.leftCode])
    if (result.leftCode) broadcastRoom(result.leftCode)
    socket.join(result.room.code)
    const payload = {
      playerId: result.playerId,
      room: toPublicRoom(result.room, result.playerId),
      sessionToken: sessionTokenFor(result.room, result.playerId),
    }
    ack?.(payload)
    broadcastRoom(result.room.code)
  })

  socket.on('rejoin', async ({ code, playerId, sessionToken }, ack) => {
    let result = reconnectSocket(String(code ?? ''), String(playerId ?? ''), socket.id, sessionToken)
    if ('error' in result && (await recoverFromSnapshot(String(code ?? ''), String(playerId ?? '')))) {
      result = reconnectSocket(String(code ?? ''), String(playerId ?? ''), socket.id, sessionToken)
    }
    if ('error' in result) {
      ack?.({ error: result.error })
      return
    }
    leaveSocketRooms(socket, [result.leftCode])
    if (result.leftCode) broadcastRoom(result.leftCode)
    socket.join(result.room.code)
    ack?.({
      playerId,
      room: toPublicRoom(result.room, playerId),
      sessionToken: sessionTokenFor(result.room, playerId),
    })
    broadcastRoom(result.room.code)
  })

  socket.on('leave', (_data, ack) => {
    const room = leaveRoom(socket.id)
    if (!room) {
      ack?.({ ok: true })
      return
    }
    socket.leave(room.code)
    ack?.({ ok: true })
    broadcastRoom(room.code)
  })

  socket.on('setCount', ({ count }, ack) => {
    const binding = getBinding(socket.id)
    if (!binding) return ack?.({ error: 'Inte ansluten' })
    const result = setQuestionCount(binding.code, binding.playerId, count)
    if ('error' in result) return ack?.({ error: result.error })
    ack?.({ ok: true })
    broadcastRoom(result.code)
  })

  socket.on('setHostPlaying', ({ playing }, ack) => {
    const binding = getBinding(socket.id)
    if (!binding) return ack?.({ error: 'Inte ansluten' })
    const result = setHostPlaying(binding.code, binding.playerId, Boolean(playing))
    if ('error' in result) return ack?.({ error: result.error })
    ack?.({ ok: true })
    broadcastRoom(result.code)
  })

  socket.on('setAdvanceMode', ({ mode }, ack) => {
    const binding = getBinding(socket.id)
    if (!binding) return ack?.({ error: 'Inte ansluten' })
    const result = setAdvanceMode(binding.code, binding.playerId, mode === 'manual' ? 'manual' : 'auto')
    if ('error' in result) return ack?.({ error: result.error })
    ack?.({ ok: true })
    broadcastRoom(result.code)
  })

  socket.on('setLanguage', ({ language }, ack) => {
    const binding = getBinding(socket.id)
    if (!binding) return ack?.({ error: 'Inte ansluten' })
    const result = setLanguage(binding.code, binding.playerId, language === 'en' ? 'en' : 'sv')
    if ('error' in result) return ack?.({ error: result.error })
    ack?.({ ok: true })
    broadcastRoom(result.code)
  })

  socket.on('setCategoryPack', ({ pack }, ack) => {
    const binding = getBinding(socket.id)
    if (!binding) return ack?.({ error: 'Inte ansluten' })
    const result = setCategoryPack(binding.code, binding.playerId, String(pack ?? 'mixed'))
    if ('error' in result) return ack?.({ error: result.error })
    ack?.({ ok: true })
    broadcastRoom(result.code)
  })

  socket.on('voteNextPack', ({ pack }, ack) => {
    const binding = getBinding(socket.id)
    if (!binding) return ack?.({ error: 'Inte ansluten' })
    const result = voteNextPack(binding.code, binding.playerId, String(pack ?? 'mixed'))
    if ('error' in result) return ack?.({ error: result.error })
    ack?.({ ok: true })
    broadcastRoom(result.code)
  })

  socket.on('setPublicLobby', ({ isPublic }, ack) => {
    const binding = getBinding(socket.id)
    if (!binding) return ack?.({ error: 'Inte ansluten' })
    const result = setPublicLobby(binding.code, binding.playerId, Boolean(isPublic))
    if ('error' in result) return ack?.({ error: result.error })
    ack?.({ ok: true })
    broadcastRoom(result.code)
  })

  socket.on('start', (_data, ack) => {
    const binding = getBinding(socket.id)
    if (!binding) return ack?.({ error: 'Inte ansluten' })
    const result = startGame(binding.code, binding.playerId)
    if ('error' in result) return ack?.({ error: result.error })
    ack?.({ ok: true })
    broadcastRoom(result.code)
  })

  socket.on('next', (_data, ack) => {
    const binding = getBinding(socket.id)
    if (!binding) return ack?.({ error: 'Inte ansluten' })
    const result = nextQuestion(binding.code, binding.playerId)
    if ('error' in result) return ack?.({ error: result.error })
    ack?.({ ok: true })
    broadcastRoom(result.code)
  })

  socket.on('end', (_data, ack) => {
    const binding = getBinding(socket.id)
    if (!binding) return ack?.({ error: 'Inte ansluten' })
    const result = endGame(binding.code, binding.playerId)
    if ('error' in result) return ack?.({ error: result.error })
    ack?.({ ok: true })
    broadcastRoom(result.code)
  })

  socket.on('rematch', (_data, ack) => {
    const binding = getBinding(socket.id)
    if (!binding) return ack?.({ error: 'Inte ansluten' })
    const result = rematch(binding.code, binding.playerId)
    if ('error' in result) return ack?.({ error: result.error })
    ack?.({ ok: true })
    broadcastRoom(result.code)
  })

  socket.on('answer', ({ answerIndex }, ack) => {
    const binding = getBinding(socket.id)
    if (!binding) return ack?.({ error: 'Inte ansluten' })
    const result = submitAnswer(binding.code, binding.playerId, answerIndex)
    if ('error' in result) return ack?.({ error: result.error })
    ack?.({ ok: true })
    broadcastRoom(result.code)
  })

  socket.on('disconnect', () => {
    disconnectSocket(socket.id, (room) => {
      broadcastRoom(room.code)
    })
  })
})

setInterval(() => {
  for (const room of allRooms().values()) {
    if (onQuestionTimeout(room) || onRevealTimeout(room)) {
      broadcastRoom(room.code)
    }
  }
}, 250)

setInterval(() => {
  pruneIdleRooms()
  scheduleSave(buildSnapshot(allPasses().values(), allRooms().values()))
}, 30_000)

async function boot() {
  const persist = await initPersist()
  const persistNow = () => scheduleSave(buildSnapshot(allPasses().values(), allRooms().values()))
  setPersistHook(persistNow)
  setPassPersistHook(persistNow)

  const snapshot = await loadSnapshot()
  if (snapshot) {
    restorePasses(snapshot.passes)
    hydrateRooms(snapshot.rooms)
    console.log(
      `Persist restore: ${snapshot.passes.length} passes, ${snapshot.rooms.length} rooms (${persist.backend})`,
    )
  } else if (persist.backend) {
    console.log(`Persist ready (${persist.backend}) — empty state`)
  } else {
    console.log(
      'Persist: memory only. Set REDIS_URL or FACTOPIA_DATA_DIR to keep Party/rooms across restarts.',
    )
  }

  const stats = await initStats()
  console.log('Stats:', stats)

  process.on('SIGTERM', () => {
    void flushPersist().finally(() => process.exit(0))
  })
  process.on('SIGINT', () => {
    void flushPersist().finally(() => process.exit(0))
  })

  httpServer.listen(PORT, () => {
    const pdiag = persistDiagnostics()
    console.log(`Factopia kör på port ${PORT}`)
    console.log(`Tillåtna origins: ${allowedOrigins.join(', ')}`)
    console.log('Betalning: avstängd — spelet är gratis')
    console.log(
      `Persist: ${pdiag.configured ? pdiag.backend : 'memory only'}${pdiag.hint ? ` | ${pdiag.hint}` : ''}`,
    )
  })
}

void boot()
