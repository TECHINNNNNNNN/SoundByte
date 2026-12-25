import test from 'node:test'
import assert from 'node:assert/strict'
import bcrypt from 'bcryptjs'
import { checkLogin } from './checkLogin.js'
import { hashPassword } from '../../utils/password.js'

const ann = { id: 'ann', email: 'ann@x.co', password: await hashPassword('right-password') }
const viaGoogle = { id: 'bob', email: 'bob@x.co', password: null }
const db = { user: { findUnique: async ({ where }) => [ann, viaGoogle].find(user => user.email === where.email) ?? null } }

test('lets in the right password only', async () => {
  assert.equal(await checkLogin(db, 'ann@x.co', 'right-password'), ann)
  assert.equal(await checkLogin(db, 'ann@x.co', 'wrong-password'), null)
})

test('nobody gets in without an account or a password', async () => {
  assert.equal(await checkLogin(db, 'nobody@x.co', 'right-password'), null)
  assert.equal(await checkLogin(db, 'bob@x.co', 'right-password'), null)
  assert.equal(await checkLogin(db, 'bob@x.co', ''), null)
})

test('does the same work for everyone, so the speed gives nothing away', async t => {
  const compare = t.mock.method(bcrypt, 'compare')
  for (const email of ['ann@x.co', 'bob@x.co', 'nobody@x.co']) await checkLogin(db, email, 'wrong-password')

  const rounds = compare.mock.calls.map(({ arguments: [, hash] }) => bcrypt.getRounds(hash))
  assert.deepEqual(rounds, [12, 12, 12])
})
