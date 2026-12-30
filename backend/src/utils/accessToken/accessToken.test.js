import test from 'node:test'
import assert from 'node:assert/strict'
import jwt from 'jsonwebtoken'
import { makeAccessToken, sessionOf } from './accessToken.js'

process.env.JWT_SECRET = 'test'

test('says which login it belongs to, for 15 minutes', t => {
  t.mock.timers.enable({ apis: ['Date'], now: new Date('2026-12-30T09:00:00Z') })
  const token = makeAccessToken('s1')
  t.mock.timers.tick(15 * 60 * 1000 - 1000)
  assert.equal(sessionOf(token), 's1')
  t.mock.timers.tick(1000)
  assert.equal(sessionOf(token), null)
})

test('refuses a token that someone else signed, or that was made for something else', () => {
  const wrong = [
    jwt.sign({ sessionId: 's1' }, 'another secret'),
    jwt.sign({ sessionId: 's1' }, null, { algorithm: 'none' }),
    jwt.sign({ userId: 'ann' }, 'test'),
    jwt.sign({ sessionId: { not: '' } }, 'test'),
    'made up',
    undefined
  ]
  for (const token of wrong) assert.equal(sessionOf(token), null)
})
