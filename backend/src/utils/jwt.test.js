import test from 'node:test'
import assert from 'node:assert/strict'

process.env.JWT_SECRET = 'for-tests'
const { generateToken, verifyToken } = await import('./jwt.js')

test('two logins in the same second get different tokens', () => {
  const one = generateToken('ann')
  const two = generateToken('ann')
  assert.notEqual(one.refreshToken, two.refreshToken)
  assert.notEqual(one.accessToken, two.accessToken)
})

test('both tokens still say whose they are, for 15 minutes and 7 days', () => {
  const { accessToken, refreshToken } = generateToken('ann')
  const access = verifyToken(accessToken)
  const refresh = verifyToken(refreshToken)
  assert.equal(access.userId, 'ann')
  assert.equal(refresh.userId, 'ann')
  assert.equal(access.exp - access.iat, 15 * 60)
  assert.equal(refresh.exp - refresh.iat, 7 * 24 * 60 * 60)
})
