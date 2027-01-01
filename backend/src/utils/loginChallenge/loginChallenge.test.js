import test from 'node:test'
import assert from 'node:assert/strict'
import { challengeFor, isChallenge } from './loginChallenge.js'

test('makes the same challenge as the example in the standard', () => {
  // RFC 7636, appendix B
  const challenge = challengeFor('dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk')
  assert.equal(challenge, 'E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM')
  assert.equal(isChallenge(challenge), true)
})

test('anything else is no challenge', () => {
  const long = 'a'.repeat(43)
  for (const text of [undefined, '', 'short', `${long}a`, `${long}\n`, `${long.slice(1)}.`, `${long.slice(1)}/`, [long]]) {
    assert.equal(isChallenge(text), false, JSON.stringify(text))
  }
})
