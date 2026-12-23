import test from 'node:test'
import assert from 'node:assert/strict'
import { generateToken, verifyToken } from '../jwt.js'
import { isAccessToken } from './isAccessToken.js'

test('tells our two tokens apart', () => {
  process.env.JWT_SECRET = 'test'
  const { accessToken, refreshToken } = generateToken('u1')

  assert.equal(isAccessToken(verifyToken(accessToken)), true)
  assert.equal(isAccessToken(verifyToken(refreshToken)), false)
})

test('refuses a token with no end date', () => {
  assert.equal(isAccessToken({ iat: 1 }), false)
})
