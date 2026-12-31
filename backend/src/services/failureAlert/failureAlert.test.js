import test from 'node:test'
import assert from 'node:assert/strict'
import { pretendRedis } from '../../lib/pretendRedis.js'
import { dailyCount } from '../../utils/dailyCount/dailyCount.js'
import { failureAlert } from './failureAlert.js'

const HOUR = 60 * 60 * 1000
const made = { success: true, userId: 'ann' }
const firstTry = { success: false, userId: 'ann', isRetry: false, error: 'AI is down' }
const secondTry = { ...firstTry, isRetry: true }

function setUp(t) {
  t.mock.timers.enable({ apis: ['Date'], now: 0 })
  t.mock.method(console, 'error', () => {})
  const emails = []
  const mail = { broken: false }
  const redis = pretendRedis()
  const tell = failureAlert(async email => {
    if (mail.broken) throw new Error('no internet')
    emails.push(email)
  }, { aboutThem: dailyCount(redis, 'about', 1), emails: dailyCount(redis, 'alerts', 5) })
  return { tell, emails, mail }
}

test('says how many failed twice, for how many people, and why, each reason once', async t => {
  const { tell, emails } = setUp(t)
  await tell([made, secondTry, secondTry, { ...secondTry, userId: 'bob', error: 'No audio' }])
  assert.deepEqual(emails, [{ count: 3, people: 2, reasons: ['AI is down', 'No audio'] }])
})

test('stays quiet about a first try, and about people without tokens', async t => {
  const { tell, emails } = setUp(t)
  await tell([made, firstTry, { ...secondTry, error: 'Out of tokens' }])
  assert.equal(emails.length, 0)
})

test('at most one email a day about the same person', async t => {
  const { tell, emails } = setUp(t)
  await tell([secondTry])
  t.mock.timers.setTime(23 * HOUR)
  await tell([secondTry])
  assert.equal(emails.length, 1)

  t.mock.timers.setTime(24 * HOUR)
  await tell([secondTry])
  assert.equal(emails.length, 2)
})

test("someone whose show always fails can't hide a problem of others", async t => {
  const { tell, emails } = setUp(t)
  await tell([secondTry])
  await tell([secondTry, { ...secondTry, userId: 'bob' }])
  assert.deepEqual(emails[1], { count: 1, people: 1, reasons: ['AI is down'] })
})

test('never more than 5 emails a day', async t => {
  const { tell, emails } = setUp(t)
  for (let i = 0; i < 9; i++) await tell([{ ...secondTry, userId: `person ${i}` }])
  assert.equal(emails.length, 5)
})

test('also tells about an episode that was made but never emailed', async t => {
  const { tell, emails } = setUp(t)
  await tell([made, { ...made, emailError: 'Email failed: service is down' }])
  assert.deepEqual(emails, [{ count: 1, people: 1, reasons: ['Email failed: service is down'] }])
})

test('when the email could not be sent, the next round tells it, even if that one went fine', async t => {
  const { tell, emails, mail } = setUp(t)
  mail.broken = true
  await tell([secondTry])
  mail.broken = false
  await tell([made])
  await tell([made])
  assert.deepEqual(emails, [{ count: 1, people: 1, reasons: ['AI is down'] }])
})
