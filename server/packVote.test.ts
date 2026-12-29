import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  createRoom,
  nextQuestion,
  revealQuestion,
  setCustomQuestions,
  startGame,
  toPublicRoom,
  voteNextPack,
} from './rooms.js'

test("pack votes never replace the host's own questions", () => {
  const { room, playerId } = createRoom('Host', 10, 'pv-custom')
  setCustomQuestions(
    room.code,
    playerId,
    Array.from({ length: 10 }, (_, i) => ({
      text: `Egen fråga ${i}`,
      options: ['a', 'b', 'c', 'd'],
      correctIndex: 0,
    })),
  )
  startGame(room.code, playerId)
  const ids = room.questions.map((q) => q.id)
  revealQuestion(room)
  assert.equal(toPublicRoom(room, playerId).packVoteOpen, false)
  assert.ok('error' in voteNextPack(room.code, playerId, 'mixed'))
  nextQuestion(room.code, playerId)
  assert.deepEqual(room.questions.map((q) => q.id), ids)
})

test('pack votes still swap an ordinary next question', () => {
  const { room, playerId } = createRoom('Host', 10, 'pv-bank')
  startGame(room.code, playerId)
  const next = room.questions[1]!.id
  revealQuestion(room)
  assert.equal(toPublicRoom(room, playerId).packVoteOpen, true)
  assert.ok(!('error' in voteNextPack(room.code, playerId, 'mixed')))
  nextQuestion(room.code, playerId)
  assert.notEqual(room.questions[1]!.id, next)
})
