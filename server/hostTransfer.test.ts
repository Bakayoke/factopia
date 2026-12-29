import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  createRoom,
  disconnectSocket,
  hydrateRooms,
  getRoom,
  joinRoom,
  leaveRoom,
  reconnectSocket,
  setRoomChangedHook,
} from './rooms.js'
import { sessionTokenFor } from './sessionTokens.js'

const MIN = 60_000

test('another player re-binding does not cancel the host handover', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'] })
  const { room } = createRoom('Host', 10, 'ht-host')
  const alva = joinRoom(room.code, 'Alva', 'ht-alva')
  assert.ok('room' in alva)
  disconnectSocket('ht-host')
  for (let i = 0; i < 4; i++) {
    t.mock.timers.tick(MIN)
    reconnectSocket(room.code, alva.playerId, 'ht-alva', sessionTokenFor(room, alva.playerId))
  }
  assert.equal(room.hostId, alva.playerId)
})

test('a host who comes back in time keeps the role', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'] })
  const { room, playerId } = createRoom('Host', 10, 'hb-host')
  joinRoom(room.code, 'Alva', 'hb-alva')
  disconnectSocket('hb-host')
  t.mock.timers.tick(MIN)
  reconnectSocket(room.code, playerId, 'hb-host2', sessionTokenFor(room, playerId))
  t.mock.timers.tick(10 * MIN)
  assert.equal(room.hostId, playerId)
})

test('joining a room whose host left while nobody was online starts a handover', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'] })
  const changed: string[] = []
  setRoomChangedHook((r) => changed.push(r.code))
  t.after(() => setRoomChangedHook(null))
  const { room } = createRoom('Host', 10, 'hl-host')
  leaveRoom('hl-host')
  const alva = joinRoom(room.code, 'Alva', 'hl-alva')
  assert.ok('room' in alva)
  t.mock.timers.tick(3 * MIN)
  assert.equal(room.hostId, alva.playerId)
  assert.deepEqual(changed, [room.code])
})

test('host who never returns after a server restart is replaced', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'] })
  const { room } = createRoom('Host', 10, 'hr-host')
  const alva = joinRoom(room.code, 'Alva', 'hr-alva')
  assert.ok('room' in alva)
  hydrateRooms([{ ...structuredClone(room), code: 'ZZZZ' }])
  const restored = getRoom('ZZZZ')!
  reconnectSocket('ZZZZ', alva.playerId, 'hr-new', sessionTokenFor(restored, alva.playerId))
  t.mock.timers.tick(3 * MIN)
  assert.equal(restored.hostId, alva.playerId)
})
