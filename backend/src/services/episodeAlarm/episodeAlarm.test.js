import test from 'node:test'
import assert from 'node:assert/strict'
import { episodeAlarm } from './episodeAlarm.js'

const MINUTE = 60 * 1000
const HOUR = 60 * MINUTE

// A pretend clock, and a database that counts how often it's asked
function setUp(t, { next = null, makeDue } = {}) {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'], now: 0 })
  t.mock.method(console, 'error', () => {})
  const db = { next, asked: 0, made: 0 }

  const reset = episodeAlarm({
    findNext: async () => {
      db.asked++
      if (db.down) throw new Error('database is down')
      return db.next
    },
    makeDue: makeDue ?? (async () => {
      if (db.next <= new Date()) {
        db.made++
        db.next = null
      }
    })
  })

  // Moves the clock one second at a time and lets everything that's waiting finish
  const pass = async ms => {
    for (let done = 0; done < ms; done += 1000) {
      t.mock.timers.tick(1000)
      for (let i = 0; i < 10; i++) await null
    }
  }
  return { db, reset, pass }
}

test('rings when the episode is due, not before', async t => {
  const { db, reset, pass } = setUp(t, { next: new Date(30 * MINUTE) })
  await reset()
  await pass(30 * MINUTE - 1000)
  assert.equal(db.made, 0)
  await pass(2000)
  assert.equal(db.made, 1)
})

test('lets the database sleep while nothing is due', async t => {
  const { db, reset, pass } = setUp(t, { next: new Date(5 * HOUR) })
  await reset()
  await pass(5 * HOUR - 1000)
  assert.equal(db.asked, 1)
})

test('looks again after six hours even with nothing planned', async t => {
  const { db, reset, pass } = setUp(t)
  await reset()
  await pass(6 * HOUR + 1000)
  assert.equal(db.asked, 2)
})

test('moves forward when someone adds an earlier episode', async t => {
  const { db, reset, pass } = setUp(t, { next: new Date(5 * HOUR) })
  await reset()
  db.next = new Date(10 * MINUTE)
  await reset()
  await pass(10 * MINUTE + 1000)
  assert.equal(db.made, 1)
})

test('makes an overdue episode right away', async t => {
  const { db, reset, pass } = setUp(t, { next: new Date(-HOUR) })
  await reset()
  await pass(1000)
  assert.equal(db.made, 1)
})

test('tries again after a minute when the database is down', async t => {
  const { db, reset, pass } = setUp(t, { next: new Date(0) })
  db.down = true
  await reset()
  db.down = false
  await pass(MINUTE + 2000)
  assert.equal(db.made, 1)
})

test('keeps going after an error, at most once a minute', async t => {
  let rings = 0
  const { reset, pass } = setUp(t, {
    next: new Date(0),
    makeDue: async () => { rings++; throw new Error('broken') }
  })
  await reset()
  await pass(10 * MINUTE)
  assert.equal(rings, 10)
})

test('never rings while episodes are still being made', async t => {
  let rings = 0
  let finish
  const { reset, pass } = setUp(t, {
    next: new Date(0),
    makeDue: () => { rings++; return new Promise(resolve => { finish = resolve }) }
  })
  await reset()
  await pass(2000)
  await reset()
  await pass(10 * MINUTE)
  assert.equal(rings, 1)

  finish()
  await pass(MINUTE + 1000)
  assert.equal(rings, 2)
})

test('a digest added while another is being made goes straight after it', async t => {
  let rings = 0
  let finish
  const { reset, pass } = setUp(t, {
    next: new Date(0),
    makeDue: () => { rings++; return new Promise(resolve => { finish = resolve }) }
  })
  await reset()
  await pass(2000)
  await reset()

  finish()
  await pass(2000)
  assert.equal(rings, 2)

  // Nobody added anything this time, so it waits the minute
  finish()
  await pass(MINUTE - 2000)
  assert.equal(rings, 2)
  await pass(3000)
  assert.equal(rings, 3)
})
