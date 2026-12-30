import test from 'node:test'
import assert from 'node:assert/strict'
import jwt from 'jsonwebtoken'
import { resetPassword } from './resetPassword.js'
import { resetSecret } from '../../utils/resetSecret/resetSecret.js'
import { comparePassword } from '../../utils/password.js'

process.env.JWT_SECRET = 'test'

// One user in memory, plus a count of how often they were logged out
function fakeDb(user) {
  const db = { user: {}, loggedOut: 0, $transaction: steps => Promise.all(steps) }
  db.user.findUnique = async ({ where }) => (where.id === user.id ? { ...user } : null)
  db.user.update = async ({ data }) => Object.assign(user, data)
  db.session = { deleteMany: async () => { db.loggedOut++ } }
  db.account = { deleteMany: async () => {} }
  db.digest = { updateMany: async () => { db.paused = true } }
  return db
}

const newUser = () => ({ id: 'u1', password: 'old-hash', emailVerified: true })
const linkFor = (user, expiresIn = '1h') => jwt.sign({ userId: user.id }, resetSecret(user), { expiresIn })

test('sets the new password and logs out everywhere', async () => {
  const user = newUser()
  const db = fakeDb(user)

  assert.equal(await resetPassword(db, linkFor(user), 'new-password'), true)
  assert.equal(await comparePassword('new-password', user.password), true)
  assert.equal(db.loggedOut, 1)
})

test('also works before the email was confirmed, and then the link confirms it', async () => {
  const user = { ...newUser(), emailVerified: false }
  const db = fakeDb(user)

  assert.equal(await resetPassword(db, linkFor(user), 'new-password'), true)
  assert.equal(await comparePassword('new-password', user.password), true)
  assert.deepEqual([user.emailVerified, db.paused], [true, true])
})

test('works only once', async () => {
  const user = newUser()
  const db = fakeDb(user)
  const link = linkFor(user)

  assert.equal(await resetPassword(db, link, 'new-password'), true)
  assert.equal(await resetPassword(db, link, 'another-password'), false)
})

test('refuses expired links, login tokens and nonsense', async () => {
  const user = newUser()
  const db = fakeDb(user)

  assert.equal(await resetPassword(db, linkFor(user, '-1s'), 'new-password'), false)
  assert.equal(await resetPassword(db, jwt.sign({ userId: 'u1' }, 'test'), 'new-password'), false)
  assert.equal(await resetPassword(db, 'nonsense', 'new-password'), false)
  assert.equal(user.password, 'old-hash')
})
