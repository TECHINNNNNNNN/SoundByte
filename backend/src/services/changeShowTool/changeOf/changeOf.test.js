import test from 'node:test'
import assert from 'node:assert/strict'
import { changeOf } from './changeOf.js'

const monday = new Date('2027-01-04T07:00:00Z')
const tuesday = new Date('2027-01-05T07:00:00Z')
const show = {
  title: 'Serie A', searchQuery: 'Serie A results', mood: 'news', language: 'thai', hosts: 'classic', audioLength: 5,
  timezone: 'Asia/Bangkok', preferredHour: 7, preferredMinute: 0, isActive: true,
  nextGenerationAt: new Date('2027-01-05T00:00:00Z'), updatedAt: monday
}
const shows = [{ ...show, id: 'a', frequency: 'weekly' }, { ...show, id: 'b', frequency: 'daily' }]
const paper = (draft, createdAt = tuesday) => ({ createdAt, metadata: { draft } })

test('keeps only what they asked for, and knows which show it is', () => {
  assert.deepEqual(changeOf({ show: 2, title: null, audioLength: 2, isActive: false }, shows), {
    showId: 'b', audioLength: 2, isActive: false
  })
})

test('leaves out what the show is already', () => {
  assert.deepEqual(changeOf({ show: 1, title: 'Serie A', weekday: 'tuesday', time: '07:00', audioLength: 2 }, shows), {
    showId: 'a', audioLength: 2
  })
})

test('adds to a change that is still on the paper', () => {
  const last = paper({ showId: 'a', audioLength: 2, time: '06:00' })
  assert.deepEqual(changeOf({ show: 1, time: '08:00' }, shows, last), { showId: 'a', audioLength: 2, time: '08:00' })
  assert.deepEqual(changeOf({ show: 1, audioLength: 5 }, shows, last), { showId: 'a', time: '06:00' })
})

test('starts over when they changed their mind', () => {
  const last = paper({ showId: 'a', isActive: false })
  assert.deepEqual(changeOf({ show: 1, startOver: true, audioLength: 2 }, shows, last), { showId: 'a', audioLength: 2 })
  assert.deepEqual(changeOf({ show: 1, startOver: true }, shows, last), { showId: 'a' })
})

test('starts over when the paper is about another show, a new one, or was saved already', () => {
  const change = { showId: 'a', audioLength: 2 }
  assert.deepEqual(changeOf({ show: 2, time: '08:00' }, shows, paper(change)), { showId: 'b', time: '08:00' })
  assert.deepEqual(changeOf({ show: 1, time: '08:00' }, shows, paper({ title: 'New' })), { showId: 'a', time: '08:00' })

  const saved = [{ ...shows[0], updatedAt: tuesday }]
  assert.deepEqual(changeOf({ show: 1, time: '08:00' }, saved, paper(change, monday)), { showId: 'a', time: '08:00' })
})

test('only a weekly show has a day of the week', () => {
  assert.deepEqual(changeOf({ show: 1, weekday: 'friday' }, shows), { showId: 'a', weekday: 'friday' })
  assert.deepEqual(changeOf({ show: 2, frequency: 'weekly', weekday: 'friday' }, shows), {
    showId: 'b', frequency: 'weekly', weekday: 'friday'
  })
  const last = paper({ showId: 'a', weekday: 'friday' })
  assert.deepEqual(changeOf({ show: 1, frequency: 'daily' }, shows, last), { showId: 'a', frequency: 'daily' })
})

test('is nothing without a real show, or when nothing would be different', () => {
  for (const show of [undefined, null, 0, 3, -1, 1.5]) assert.equal(changeOf({ show, audioLength: 2 }, shows), null)
  assert.equal(changeOf({ show: 2 }, shows), null)
  assert.equal(changeOf({ show: 2, audioLength: 5, weekday: 'friday' }, shows), null)
})
