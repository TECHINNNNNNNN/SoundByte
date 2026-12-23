import test from 'node:test'
import assert from 'node:assert/strict'
import jwt from 'jsonwebtoken'
import { stopDigest } from './stopDigest.js'
import { unsubscribeSecret } from '../../utils/unsubscribeSecret/unsubscribeSecret.js'

process.env.JWT_SECRET = 'test'

// Digests in memory
const fakeDb = digests => ({
  digest: {
    updateMany: async ({ where, data }) => {
      const found = digests.filter(d => d.id === where.id && d.isActive === where.isActive)
      found.forEach(d => Object.assign(d, data))
      return { count: found.length }
    }
  }
})

const linkFor = digestId => jwt.sign({ digestId }, unsubscribeSecret())

test('stops only that digest, also with a double click', async () => {
  const digests = [{ id: 'd1', isActive: true }, { id: 'd2', isActive: true }]
  const db = fakeDb(digests)

  const doubleClick = [stopDigest(db, linkFor('d1')), stopDigest(db, linkFor('d1'))]
  assert.deepEqual(await Promise.all(doubleClick), [true, true])
  assert.deepEqual(digests.map(d => d.isActive), [false, true])
})

test('is fine with a digest that was already deleted', async () => {
  assert.equal(await stopDigest(fakeDb([]), linkFor('gone')), true)
})

test('refuses login tokens and nonsense', async () => {
  const digests = [{ id: 'd1', isActive: true }]
  const db = fakeDb(digests)

  assert.equal(await stopDigest(db, jwt.sign({ digestId: 'd1' }, 'test')), false)
  assert.equal(await stopDigest(db, 'nonsense'), false)
  assert.equal(digests[0].isActive, true)
})
