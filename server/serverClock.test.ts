import { test } from 'node:test'
import assert from 'node:assert/strict'
import { serverNow, syncServerClock } from '../client/src/serverClock.js'

test('countdown clock follows the server when the device clock is wrong', (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: 1_000_000 })
  const server = 1_000_000 - 5 * 60_000 // device is 5 min fast
  syncServerClock(server)
  assert.equal(serverNow(), server)
  t.mock.timers.tick(3000)
  assert.equal(serverNow(), server + 3000)
  syncServerClock(undefined) // older server: keep the last known offset
  assert.equal(serverNow(), server + 3000)
})
