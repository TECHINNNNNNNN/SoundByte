import test from 'node:test'
import assert from 'node:assert/strict'
import { findNextEpisode } from './findNextEpisode.js'

const at = time => new Date(`2027-01-04T${time}:00Z`)

const db = (...rows) => ({
  digest: {
    findFirst: async () => rows.filter(({ waitUntil }) => !waitUntil).sort((a, b) => a.nextGenerationAt - b.nextGenerationAt)[0] ?? null,
    findMany: async () => rows.filter(({ waitUntil }) => waitUntil)
  }
})
const show = (due, waitUntil = null) => ({ nextGenerationAt: at(due), waitUntil })

test('half an hour before the first one is due', async () => {
  assert.deepEqual(await findNextEpisode(db(show('12:00'), show('09:00'))), at('08:30'))
})

test('a second try can be the first thing to do, or not', async () => {
  assert.deepEqual(await findNextEpisode(db(show('12:00'), show('09:00', at('09:46')))), at('09:46'))
  assert.deepEqual(await findNextEpisode(db(show('10:00'), show('09:00', at('09:46')))), at('09:30'))
})

test('nothing planned', async () => {
  assert.equal(await findNextEpisode(db()), undefined)
})
