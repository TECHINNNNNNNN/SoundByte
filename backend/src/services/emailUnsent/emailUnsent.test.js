import test from 'node:test'
import assert from 'node:assert/strict'
import { emailUnsent } from './emailUnsent.js'

const now = new Date('2026-12-25T12:00:00Z')
const minutesAgo = minutes => new Date(now - minutes * 60 * 1000)
const digest = { id: 'd1', userId: 'ann', title: 'Space', isActive: true, user: { email: 'ann@x.co' } }

function fakeDb(rows) {
  return {
    digestDelivery: {
      findMany: async ({ where }) => rows.filter(row =>
        row.delivered === where.delivered && (row.emailAt ?? null) === where.emailAt &&
        row.createdAt > where.createdAt.gt && row.createdAt < where.createdAt.lt &&
        row.digest.isActive === where.digest.isActive)
    }
  }
}

async function sentFrom(rows, answer = null) {
  const sent = []
  const results = await emailUnsent(fakeDb(rows), async (digest, delivery) => {
    sent.push([digest.user.email, delivery.id])
    return answer
  }, now)
  return { sent, results }
}

test('sends the ones that never went out', async () => {
  const { sent, results } = await sentFrom([
    { id: 'lost', delivered: false, createdAt: minutesAgo(2), digest },
    { id: 'sent', delivered: true, createdAt: minutesAgo(2), digest }
  ])
  assert.deepEqual(sent, [['ann@x.co', 'lost']])
  assert.deepEqual(results, [{ success: true, userId: 'ann', emailError: null }])
})

test('leaves alone what is being sent now, older than a day, not due yet, or from a stopped digest', async () => {
  const { sent } = await sentFrom([
    { id: 'just made', delivered: false, createdAt: minutesAgo(0.2), digest },
    { id: 'old', delivered: false, createdAt: minutesAgo(25 * 60), digest },
    { id: 'not due yet', delivered: false, emailAt: minutesAgo(-20), createdAt: minutesAgo(9), digest },
    { id: 'stopped', delivered: false, createdAt: minutesAgo(2), digest: { ...digest, isActive: false } }
  ])
  assert.deepEqual(sent, [])
})

test('says why when one still fails, and goes on with the next', async () => {
  const { sent, results } = await sentFrom([
    { id: 'a', delivered: false, createdAt: minutesAgo(3), digest },
    { id: 'b', delivered: false, createdAt: minutesAgo(2), digest }
  ], 'Email failed: service is down')
  assert.equal(sent.length, 2)
  assert.equal(results[0].emailError, 'Email failed: service is down')
})
