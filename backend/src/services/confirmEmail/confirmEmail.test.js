import test from 'node:test'
import assert from 'node:assert/strict'
import jwt from 'jsonwebtoken'
import { confirmEmail } from './confirmEmail.js'
import { confirmSecret } from '../../utils/confirmSecret/confirmSecret.js'

process.env.JWT_SECRET = 'test'

const ann = { id: 'ann', email: 'ann@x.co', emailVerified: false }
const bob = { id: 'bob', email: 'bob@x.co', emailVerified: false }
const linkFor = (user, expiresIn = '24h') => jwt.sign({ userId: user.id }, confirmSecret(user), { expiresIn })

function fakeDb() {
  const db = { confirmed: [] }
  db.user = { update: async ({ where, data }) => { if (data.emailVerified) db.confirmed.push(where.id) } }
  return db
}

test('confirms the email', async () => {
  const db = fakeDb()
  assert.equal(await confirmEmail(db, ann, linkFor(ann)), true)
  assert.deepEqual(db.confirmed, ['ann'])
})

test("refuses someone else's link, expired ones, login tokens and nonsense", async () => {
  const db = fakeDb()
  assert.equal(await confirmEmail(db, ann, linkFor(bob)), false)
  assert.equal(await confirmEmail(db, ann, linkFor(ann, '-1s')), false)
  assert.equal(await confirmEmail(db, ann, jwt.sign({ userId: 'ann' }, 'test')), false)
  assert.equal(await confirmEmail(db, ann, 'nonsense'), false)
  assert.equal(await confirmEmail(db, ann, undefined), false)
  assert.deepEqual(db.confirmed, [])
})

test("clicking your own link again later is fine, but someone else's still isn't", async () => {
  const db = fakeDb()
  const confirmed = { ...ann, emailVerified: true }
  assert.equal(await confirmEmail(db, confirmed, linkFor(ann, '-1s')), true)
  assert.equal(await confirmEmail(db, confirmed, linkFor(bob)), false)
  assert.deepEqual(db.confirmed, [])
})
