import test from 'node:test'
import assert from 'node:assert/strict'
import { cancelSessions } from './cancelSessions.js'

// Returns the tokens we asked the database to delete
async function cancelled(refreshTokens) {
  let asked
  const db = { session: { deleteMany: async ({ where }) => { asked = where.sessionToken.in } } }
  await cancelSessions(db, refreshTokens)
  return asked
}

test('cancels the token from the site and the one from the cookie', async () => {
  assert.deepEqual(await cancelled(['from-site', 'from-cookie']), ['from-site', 'from-cookie'])
})

test('works when one of them is missing', async () => {
  assert.deepEqual(await cancelled(['from-site', undefined]), ['from-site'])
  assert.deepEqual(await cancelled([null, undefined]), [])
})

test('ignores a trick that would match everyone', async () => {
  assert.deepEqual(await cancelled([{ not: '' }, ['a']]), [])
})
