import test from 'node:test'
import assert from 'node:assert/strict'
import { pretendRedis } from '../../lib/pretendRedis.js'
import { dailyCount } from '../../utils/dailyCount/dailyCount.js'
import { NotEnough, payFirst, ThrownAway, TooManyFailures } from './payFirst.js'

// Ann has this many tokens left
function shop(left) {
  const purse = { left }
  const { pay, giveBackAll } = payFirst({
    take: async ({ price }) => {
      if (price > purse.left) return null
      purse.left -= price
      return { tokens: price }
    },
    close: async ({ tokens }, price) => { purse.left += tokens - price },
    failures: dailyCount(pretendRedis(), 'failures', 2)
  })
  return { purse, giveBackAll, pay: (price, work, userId = 'ann') => pay({ userId, price }, work) }
}

const googleIsDown = async () => { throw new Error('Google is down') }
const thrownAway = async () => { throw new ThrownAway() }

test('takes the price before the work starts', async () => {
  const { purse, pay } = shop(100)
  await pay(30, async () => {
    assert.equal(purse.left, 70)
    return {}
  })
  assert.equal(purse.left, 70)
})

test("doesn't start without enough", async () => {
  const { purse, pay } = shop(20)
  let started = false
  await assert.rejects(pay(30, async () => { started = true }), NotEnough)
  assert.equal(started, false)
  assert.equal(purse.left, 20)
})

test('gives back what it turned out not to cost', async () => {
  const { purse, pay } = shop(100)
  await pay(30, async () => ({ price: 12 }))
  assert.equal(purse.left, 88)
})

test('gives everything back when we fail, but not when they threw it away', async () => {
  const { purse, pay } = shop(100)
  await assert.rejects(pay(30, googleIsDown), /Google is down/)
  assert.equal(purse.left, 100)
  await assert.rejects(pay(30, thrownAway), ThrownAway)
  assert.equal(purse.left, 70)
})

test('stops for the day after too many failures, only for that person', async () => {
  const { pay } = shop(1000)
  await assert.rejects(pay(30, googleIsDown))
  for (let i = 0; i < 3; i++) await assert.rejects(pay(30, thrownAway), ThrownAway) // Paid for, so they don't count
  await assert.rejects(pay(30, googleIsDown))

  let started = false
  await assert.rejects(pay(30, async () => { started = true }), TooManyFailures)
  assert.equal(started, false)
  await pay(30, async () => ({}), 'bob')
})

test('a server that stops gives back what is unfinished, and only once', async () => {
  const { purse, pay, giveBackAll } = shop(100)
  let finish
  const work = pay(30, () => new Promise(resolve => { finish = () => resolve({ price: 12 }) }))
  await new Promise(setImmediate)

  await giveBackAll()
  assert.equal(purse.left, 100)
  finish()
  await work
  assert.equal(purse.left, 100)
})
