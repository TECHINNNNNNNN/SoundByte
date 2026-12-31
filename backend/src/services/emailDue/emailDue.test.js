import test from 'node:test'
import assert from 'node:assert/strict'
import { emailDue } from './emailDue.js'

const minutesAgo = n => new Date(Date.now() - n * 60 * 1000)

function setUp(count) {
  const rows = Array.from({ length: count }, (_, i) => ({ id: `e${i}`, emailAt: minutesAgo(1), digest: { userId: `person ${i}` } }))
  const db = {
    digestDelivery: {
      findFirst: async ({ where }) => rows.find(row => row.emailAt && row.emailAt <= where.emailAt.lte) ?? null,
      updateMany: async ({ where, data }) => {
        const row = rows.find(({ id, emailAt }) => id === where.id && +emailAt === +where.emailAt)
        if (row) Object.assign(row, data)
        return { count: row ? 1 : 0 }
      }
    }
  }
  return { db, rows }
}

test('sends each one once, and never more than two at a time', async () => {
  const { db, rows } = setUp(7)
  const sent = []
  let now = 0
  let most = 0
  await emailDue(db, async (_digest, { id }) => {
    most = Math.max(most, ++now)
    await new Promise(resolve => setTimeout(resolve, 2))
    now--
    sent.push(id)
    return null
  })
  assert.deepEqual(sent.sort(), rows.map(({ id }) => id))
  assert.equal(most, 2)
  assert.deepEqual(rows.map(({ emailAt }) => emailAt), Array(7).fill(null))
})

test('one that still fails is not tried forever, and we hear why', async () => {
  const { db, rows } = setUp(1)
  const results = await emailDue(db, async () => 'Email failed: service is down')
  assert.deepEqual(results, [{ success: true, userId: 'person 0', emailError: 'Email failed: service is down' }])
  assert.equal(rows[0].emailAt, null)
})
