import test from 'node:test'
import assert from 'node:assert/strict'
import { takeDueEmail } from './takeDueEmail.js'

const minutesAgo = n => new Date(Date.now() - n * 60 * 1000)

// Only changes a row if nobody else did first, like the real database
const fakeDb = rows => ({
  digestDelivery: {
    findFirst: async ({ where }) => {
      const [first] = rows.filter(row => row.emailAt && row.emailAt <= where.emailAt.lte).sort((a, b) => a.emailAt - b.emailAt)
      return first ? { ...first } : null
    },
    updateMany: async ({ where, data }) => {
      const row = rows.find(({ id, emailAt }) => id === where.id && +emailAt === +where.emailAt)
      if (row) Object.assign(row, data)
      return { count: row ? 1 : 0 }
    }
  }
})
const episode = (id, emailAt) => ({ id, emailAt, digest: { id: `show of ${id}` } })

test('takes the one that has waited longest', async () => {
  const { digest, delivery } = await takeDueEmail(fakeDb([episode('a', minutesAgo(1)), episode('b', minutesAgo(3))]))
  assert.equal(delivery.id, 'b')
  assert.equal(digest.id, 'show of b')
})

test('leaves alone what is not due, or sent already', async () => {
  assert.equal(await takeDueEmail(fakeDb([episode('early', minutesAgo(-10)), episode('sent', null)])), null)
})

test('two asking at the same moment never get the same one', async () => {
  const db = fakeDb([episode('a', minutesAgo(2)), episode('b', minutesAgo(1))])
  const taken = await Promise.all([takeDueEmail(db), takeDueEmail(db), takeDueEmail(db)])
  assert.deepEqual(taken.map(job => job?.delivery.id ?? null).sort(), ['a', 'b', null])
})
