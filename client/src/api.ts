import { installWakeReconnect } from './wakeReconnect'
import { syncServerClock } from './serverClock'
import { captureSessionToken, withSessionToken } from './sessionToken'
import { io, Socket } from 'socket.io-client'
import type {
  AdvanceMode,
  CategoryPackId,
  PublicCustomQuestion,
  PublicLobbyCard,
  PublicRoom,
  QuizLanguage,
  TeamId,
} from './types'

const SESSION_KEY = 'factopia-session'

export type Session = { code: string; playerId: string; name: string }
export type ReactionEvent = { emoji: string; from: string; at: number }

type ConnectionHandlers = {
  onRoom?: (room: PublicRoom) => void
  onConnection?: (ok: boolean) => void
  onReaction?: (reaction: ReactionEvent) => void
}

export function loadSession(): Session | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY)
    return raw ? (JSON.parse(raw) as Session) : null
  } catch {
    return null
  }
}

export function saveSession(session: Session) {
  localStorage.setItem(SESSION_KEY, JSON.stringify(session))
}

export function clearSession() {
  localStorage.removeItem(SESSION_KEY)
}

let socket: Socket | null = null
let rejoinInFlight: Promise<Ack<{ playerId: string; room: PublicRoom }> | null> | null = null
/** Bumped on create/join/leave so in-flight auto-rejoin cannot yank UI to a stale room. */
let sessionEpoch = 0
let connectionListenersAttached = false

const handlers: ConnectionHandlers = {}

export function bumpSessionEpoch() {
  sessionEpoch += 1
  return sessionEpoch
}

function socketUrl() {
  const url = import.meta.env.VITE_SOCKET_URL as string | undefined
  return url && url.length > 0 ? url : undefined
}

export function getSocket() {
  if (!socket) {
    socket = io(socketUrl(), {
      autoConnect: true,
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 800,
      reconnectionDelayMax: 5000,
      timeout: 20_000,
    })
    installWakeReconnect(socket, () => ensureSessionBound())
  }

  if (!connectionListenersAttached) {
    connectionListenersAttached = true
    socket.on('connect', () => {
      handlers.onConnection?.(true)
      void ensureSessionBound()
    })
    socket.on('disconnect', () => {
      handlers.onConnection?.(false)
    })
    socket.on('room', (room: PublicRoom) => {
      syncServerClock(room.serverNow)
      const session = loadSession()
      // No session (left / mid create) or wrong room → ignore (prevents home-screen yank)
      if (!session || room.code !== session.code) return
      handlers.onRoom?.(room)
    })
    socket.on('reaction', (payload: ReactionEvent) => {
      handlers.onReaction?.(payload)
    })
  }

  return socket
}

export function bindSocketHandlers(next: ConnectionHandlers) {
  handlers.onRoom = next.onRoom
  handlers.onConnection = next.onConnection
  handlers.onReaction = next.onReaction
  getSocket()
}

function isSessionDeadError(error?: string) {
  if (!error) return false
  const e = error.toLowerCase()
  return (
    e.includes('finns inte') ||
    e.includes('hittades inte') ||
    e.includes('not found') ||
    e.includes('hittade inget') ||
    e.includes('spelaren hittades inte')
  )
}

export async function ensureSessionBound(
  retries = 4,
): Promise<Ack<{ playerId: string; room: PublicRoom }> | null> {
  const session = loadSession()
  if (!session) return null
  if (rejoinInFlight) return rejoinInFlight

  const epochAtStart = sessionEpoch

  rejoinInFlight = (async () => {
    let last: Ack<{ playerId: string; room: PublicRoom }> = {
      error: 'rejoin failed',
    } as Ack<{ playerId: string; room: PublicRoom }>
    for (let i = 0; i < retries; i++) {
      if (sessionEpoch !== epochAtStart) return null
      const current = loadSession()
      if (!current || current.code !== session.code || current.playerId !== session.playerId) {
        return null
      }
      last = await rejoinGame(current.code, current.playerId)
      if (sessionEpoch !== epochAtStart) return null
      if (!last.error && last.room) {
        // Only persist if session still matches (create/join may have replaced it)
        const still = loadSession()
        if (
          still &&
          still.code === current.code &&
          still.playerId === current.playerId &&
          sessionEpoch === epochAtStart
        ) {
          saveSession(still)
        }
        return last
      }
      if (isSessionDeadError(last.error)) {
        break
      }
      await new Promise((r) => setTimeout(r, 700 * (i + 1)))
    }
    if (sessionEpoch !== epochAtStart) return null
    if (isSessionDeadError(last.error)) {
      const still = loadSession()
      if (still?.code === session.code && still.playerId === session.playerId) {
        clearSession()
      }
    }
    return last
  })()

  try {
    return await rejoinInFlight
  } finally {
    rejoinInFlight = null
  }
}

function whenConnected(): Promise<Socket> {
  const s = getSocket()
  if (s.connected) return Promise.resolve(s)
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      cleanup()
      reject(new Error('Kunde inte ansluta till servern. Kolla nätverket och försök igen.'))
    }, 20_000)

    // Don't give up on a single failed attempt: socket.io keeps retrying,
    // and a brief network blip should feel like a pause, not an error.
    const onConnect = () => {
      cleanup()
      resolve(s)
    }
    const cleanup = () => {
      clearTimeout(timer)
      s.off('connect', onConnect)
    }

    s.on('connect', onConnect)
    if (!s.active) s.connect()
  })
}

type Ack<T> = T & { error?: string }

async function emitAck<T>(event: string, data: unknown): Promise<Ack<T>> {
  try {
    const s = await whenConnected()
    // Never auto-rejoin before create/join/leave — that races and restores stale rooms
    if (event !== 'create' && event !== 'join' && event !== 'rejoin' && event !== 'leave') {
      await ensureSessionBound(2)
    }
    return await new Promise<Ack<T>>((resolve) => {
      s.timeout(12_000).emit(event, withSessionToken(data), (err: Error | null, res: Ack<T>) => {
        if (!err) {
          captureSessionToken(res, data)
          syncServerClock((res as { room?: PublicRoom } | undefined)?.room?.serverNow)
        }
        if (err) resolve({ error: 'Inget svar från servern' } as Ack<T>)
        else resolve(res ?? ({ error: 'Tomt svar' } as Ack<T>))
      })
    })
  } catch (e) {
    return { error: e instanceof Error ? e.message : 'Anslutningsfel' } as Ack<T>
  }
}

export function createGame(
  name: string,
  questionCount: number,
  hostPlays: boolean,
  advanceMode: AdvanceMode,
  language: QuizLanguage,
) {
  bumpSessionEpoch()
  // Drop old session before create so a reconnect mid-flight cannot rejoin the previous room
  clearSession()
  return emitAck<{ playerId: string; room: PublicRoom }>('create', {
    name,
    questionCount,
    hostPlays,
    advanceMode,
    language,
  })
}

export function joinGame(code: string, name: string) {
  bumpSessionEpoch()
  clearSession()
  return emitAck<{
    playerId: string
    room: PublicRoom
    code?: string
    roomCode?: string
  }>('join', { code, name })
}

export function rejoinGame(code: string, playerId: string) {
  return emitAck<{ playerId: string; room: PublicRoom }>('rejoin', { code, playerId })
}

export function leaveGame() {
  bumpSessionEpoch()
  clearSession()
  return emitAck<{ ok?: boolean }>('leave', {})
}

export function setCount(count: number) {
  return emitAck<{ ok?: boolean }>('setCount', { count })
}

export function setHostPlaying(playing: boolean) {
  return emitAck<{ ok?: boolean }>('setHostPlaying', { playing })
}

export function setAdvanceMode(mode: AdvanceMode) {
  return emitAck<{ ok?: boolean }>('setAdvanceMode', { mode })
}

export function setLanguage(language: QuizLanguage) {
  return emitAck<{ ok?: boolean }>('setLanguage', { language })
}

export function setCategoryPack(pack: CategoryPackId) {
  return emitAck<{ ok?: boolean }>('setCategoryPack', { pack })
}

export function voteNextPack(pack: CategoryPackId) {
  return emitAck<{ ok?: boolean }>('voteNextPack', { pack })
}

export function setPublicLobby(isPublic: boolean) {
  return emitAck<{ ok?: boolean }>('setPublicLobby', { isPublic })
}

export function setRoomTitle(title: string) {
  return emitAck<{ ok?: boolean }>('setRoomTitle', { title })
}

export function setCustomQuestions(questions: PublicCustomQuestion[]) {
  return emitAck<{ ok?: boolean }>('setCustomQuestions', { questions })
}

export function setTeamMode(enabled: boolean) {
  return emitAck<{ ok?: boolean }>('setTeamMode', { enabled })
}

export function setPlayerTeam(targetPlayerId: string, teamId: TeamId | null) {
  return emitAck<{ ok?: boolean }>('setPlayerTeam', { targetPlayerId, teamId })
}

export function sendReaction(emoji: string) {
  return emitAck<{ ok?: boolean }>('reaction', { emoji })
}

export function startGame() {
  return emitAck<{ ok?: boolean }>('start', {})
}

export function rematchGame() {
  return emitAck<{ ok?: boolean }>('rematch', {})
}

export function nextQuestion() {
  return emitAck<{ ok?: boolean }>('next', {})
}

export function endGame() {
  return emitAck<{ ok?: boolean }>('end', {})
}

export function submitAnswer(answerIndex: number) {
  return emitAck<{ ok?: boolean }>('answer', { answerIndex })
}

function apiBase() {
  const url = import.meta.env.VITE_SOCKET_URL as string | undefined
  if (url && url.length > 0) return url.replace(/\/$/, '')
  if (typeof window !== 'undefined') return window.location.origin
  return ''
}

export async function fetchLobbies(lang?: QuizLanguage): Promise<{
  lobbies: PublicLobbyCard[]
  onlineRooms: number
  weekThemePack?: CategoryPackId
  activity?: {
    gamesTonight: number
    liveRooms: number
    livePlayers: number
    openLobbies: number
  }
}> {
  try {
    const q = lang ? `?lang=${lang}` : ''
    const res = await fetch(`${apiBase()}/api/lobbies${q}`)
    if (!res.ok) throw new Error('lobbies failed')
    return (await res.json()) as {
      lobbies: PublicLobbyCard[]
      onlineRooms: number
      weekThemePack?: CategoryPackId
      activity?: {
        gamesTonight: number
        liveRooms: number
        livePlayers: number
        openLobbies: number
      }
    }
  } catch {
    return { lobbies: [], onlineRooms: 0 }
  }
}

export async function trackMetric(
  event: 'game_start' | 'game_finished' | 'share_results',
  meta?: string,
) {
  try {
    await fetch(`${apiBase()}/api/metrics`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ event, meta }),
    })
  } catch {
    // ignore
  }
}
