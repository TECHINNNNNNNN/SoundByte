import test from 'node:test'
import assert from 'node:assert/strict'
import { cancelSession } from './cancelSession.js'
import { hashToken } from '../../utils/hashToken/hashToken.js'

// Returns what we asked the database to delete, each time we asked
async function cancelled(refreshToken) {
  const asked = []
  await cancelSession({ session: { deleteMany: async ({ where }) => { asked.push(where) } } }, refreshToken)
  return asked
}

test('ends only the login of this token', async () => {
  assert.deepEqual(await cancelled('ann'), [{ sessionToken: hashToken('ann') }])
})

test('does nothing without a token, or with a trick that would match everyone', async () => {
  for (const nothing of [undefined, null, { not: '' }, ['ann']]) {
    assert.deepEqual(await cancelled(nothing), [])
  }
})
