import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { eveningPack } from './evening-packs.js'
import { sanitizeCustomQuestions } from './premium.js'

test('new year pack passes the same validation as the lobby save', () => {
  for (const lang of ['sv', 'en'] as const) {
    const pack = eveningPack('newYear', lang)
    assert.equal(pack.length, 20)
    for (const q of pack) assert.equal(new Set(q.options).size, 4, q.text)
    const res = sanitizeCustomQuestions(pack, 40)
    assert.ok('questions' in res, JSON.stringify(res))
  }
})

test('client and server copies of the evening packs match', () => {
  const body = (p: string) => readFileSync(new URL(p, import.meta.url), 'utf8').split('\n').slice(1).join('\n')
  assert.equal(body('./evening-packs.ts'), body('../client/src/eveningPacks.ts'))
})
