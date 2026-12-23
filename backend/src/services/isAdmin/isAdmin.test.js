import test from 'node:test'
import assert from 'node:assert/strict'
import { isAdmin } from './isAdmin.js'

const roles = { ann: 'admin', bob: 'user', cat: 'Admin', dan: '' }
const db = { user: { findUnique: async ({ where }) => where.id in roles ? { role: roles[where.id] } : null } }

test('knows an admin', async () => {
  assert.equal(await isAdmin(db, 'ann'), true)
})

test('nobody else counts as one', async () => {
  for (const id of ['bob', 'cat', 'dan', 'not a user', undefined]) {
    assert.equal(await isAdmin(db, id), false, `${id}`)
  }
})
