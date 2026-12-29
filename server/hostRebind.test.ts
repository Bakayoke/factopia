import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createRoom, joinRoom, reconnectSocket } from './rooms.js'
import { sessionTokenFor } from './sessionTokens.js'

test('host keeps the host role when the same socket re-binds (tab switch / wake)', () => {
  const { room, playerId } = createRoom('Host', 10, 'sock-host', false)
  const joined = joinRoom(room.code, 'Alva', 'sock-alva')
  assert.ok('room' in joined)
  const res = reconnectSocket(room.code, playerId, 'sock-host', sessionTokenFor(room, playerId))
  assert.ok('room' in res)
  assert.equal(room.hostId, playerId)
  assert.equal(room.players.find((p) => p.id === playerId)?.connected, true)
})

test('re-binding a socket to another room still releases the old seat and hands over host', () => {
  const a = createRoom('Host', 10, 'sock-a', false)
  const alva = joinRoom(a.room.code, 'Alva', 'sock-b')
  assert.ok('room' in alva)
  const b = createRoom('Other', 10, 'sock-c', false)
  const res = reconnectSocket(b.room.code, b.playerId, 'sock-a', sessionTokenFor(b.room, b.playerId))
  assert.ok('room' in res)
  assert.equal(a.room.hostId, alva.playerId)
  assert.equal(b.room.hostId, b.playerId)
})
