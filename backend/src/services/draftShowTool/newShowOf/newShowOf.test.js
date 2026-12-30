import test from 'node:test'
import assert from 'node:assert/strict'
import { newShowOf } from './newShowOf.js'

const shows = [{
  id: 'a', title: 'World news', searchQuery: 'The biggest stories', mood: 'news', language: 'english', hosts: 'classic',
  frequency: 'daily', audioLength: 5, timezone: 'Asia/Bangkok', preferredHour: 7, preferredMinute: 0, isActive: true,
  nextGenerationAt: new Date('2027-01-05T00:00:00Z')
}]
const copy = {
  title: 'World news', searchQuery: 'The biggest stories', mood: 'news', language: 'english', hosts: 'classic',
  frequency: 'daily', weekday: null, time: '07:00', audioLength: 5
}

test('a copy of a show on the table is not a new show, also halfway', () => {
  assert.equal(newShowOf(copy, shows), null)
  assert.equal(newShowOf({ title: 'World news' }, shows), null)
})

test('it is one as soon as anything is different', () => {
  const spicy = { ...copy, mood: 'spicy' }
  assert.equal(newShowOf(spicy, shows), spicy)
  assert.equal(newShowOf(copy, []), copy)
})

test('it has to be about something', () => {
  assert.equal(newShowOf({ ...copy, title: '—', searchQuery: '—' }, shows), null)
  for (const title of ['1984', 'ข่าวทอง']) assert.ok(newShowOf({ ...copy, title }, shows))
})
