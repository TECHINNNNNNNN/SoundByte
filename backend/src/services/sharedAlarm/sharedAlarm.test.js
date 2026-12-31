import test from 'node:test'
import assert from 'node:assert/strict'
import { sharedAlarm } from './sharedAlarm.js'

const MINUTE = 60 * 1000

test('a show ordered on one server rings on the other one too, without an endless back and forth', async t => {
  t.mock.timers.enable({ apis: ['Date', 'setTimeout'], now: 0 })
  let next = null
  const rang = []
  const listeners = []
  let told = 0

  const [resetOne] = ['one', 'two'].map(server => sharedAlarm({
    tell: name => { told++; listeners.filter(l => l.server !== server && l.name === name).forEach(l => l.reset()) },
    hear: (name, reset) => listeners.push({ server, name, reset })
  }, 'shows', { findNext: async () => next, doDue: async () => { rang.push(server); next = null } }))

  next = new Date(10 * MINUTE)
  await resetOne()
  await new Promise(setImmediate)
  assert.equal(told, 1)

  t.mock.timers.tick(10 * MINUTE + 1000)
  assert.deepEqual(rang.sort(), ['one', 'two'])
})
