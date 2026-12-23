import test from 'node:test'
import assert from 'node:assert/strict'
import { changeName } from './changeName.js'

// Keeps what would be saved, and gives back only the fields that were asked for
function dbWithAnn() {
  const ann = { id: 'ann', email: 'ann@x.co', name: 'Ann', avatar: null, emailVerified: true, password: 'hash' }
  const update = async ({ where, data, select }) => {
    assert.equal(where.id, 'ann')
    Object.assign(ann, data)
    return Object.fromEntries(Object.keys(select).map(key => [key, ann[key]]))
  }
  return { ann, db: { user: { update } } }
}

test('saves the new name without extra spaces', async () => {
  const { ann, db } = dbWithAnn()
  const user = await changeName(db, 'ann', '  Ann   Lee ')
  assert.equal(ann.name, 'Ann Lee')
  assert.equal(user.name, 'Ann Lee')
})

test('never gives back the password', async () => {
  const { db } = dbWithAnn()
  assert.equal('password' in await changeName(db, 'ann', 'Ann Lee'), false)
})

test('takes 50 characters but not 51', async () => {
  const { ann, db } = dbWithAnn()
  assert.equal((await changeName(db, 'ann', 'a'.repeat(50))).name.length, 50)
  assert.equal(await changeName(db, 'ann', 'a'.repeat(51)), null)
  assert.equal(ann.name.length, 50)
})

test('refuses an empty name or something that is not text', async () => {
  const { ann, db } = dbWithAnn()
  for (const name of ['', '   ', undefined, null, 42, { set: 'x' }]) {
    assert.equal(await changeName(db, 'ann', name), null)
  }
  assert.equal(ann.name, 'Ann')
})
