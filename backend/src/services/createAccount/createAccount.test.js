import test from 'node:test'
import assert from 'node:assert/strict'
import { createAccount } from './createAccount.js'
import { comparePassword } from '../../utils/password.js'

const db = { user: { create: async ({ data }) => data } }
const ann = { name: 'Ann', email: 'ann@x.co', password: 'long enough' }

test('saves the name, the email and a scrambled password', async () => {
  const saved = await createAccount(db, ann)
  assert.equal(saved.name, 'Ann')
  assert.equal(saved.email, 'ann@x.co')
  assert.notEqual(saved.password, ann.password)
  assert.equal(await comparePassword(ann.password, saved.password), true)
})

test("nobody can sign up as an admin or skip confirming their email", async () => {
  const saved = await createAccount(db, { ...ann, role: 'admin', emailVerified: true, id: 'x', subscription: { create: {} } })
  assert.deepEqual(Object.keys(saved).sort(), ['email', 'name', 'password'])
})
