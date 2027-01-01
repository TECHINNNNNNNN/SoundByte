import test from 'node:test'
import assert from 'node:assert/strict'
import { theirTable } from './theirTable.js'

const show = {
  id: 'secret-id', userId: 'secret-user', title: 'Serie A', searchQuery: 'Serie A results', mood: 'friends',
  language: 'thai', hosts: 'classic', frequency: 'weekly', audioLength: 5, timezone: 'Asia/Bangkok',
  preferredHour: 7, preferredMinute: 5, isActive: true, nextGenerationAt: new Date('2027-01-04T00:05:00Z'),
  _count: { deliveries: 12 }
}

test('numbers the shows and tells when they come, on their own clock', () => {
  const text = theirTable([{ ...show, title: 'First' }, show], { isPro: true })
  const second = JSON.parse(text.split('\n')[2])
  assert.equal(second.show, 2)
  assert.equal(second.weekday, 'monday')
  assert.equal(second.time, '07:05')
  assert.match(second.next, /Monday.*4 January.*07:05/)
})

test('never gives away an id', () => {
  assert.doesNotMatch(theirTable([show], { isPro: true }), /secret/)
})

test('knows about a paused show, an empty table and the free plan', () => {
  assert.match(theirTable([{ ...show, isActive: false }], { isPro: true }), /"next":"paused"/)
  assert.match(theirTable([], { isPro: false }), /no shows[^]*free plan/)
})

test('in the app it never hears about Pro, so it can\'t talk about it', () => {
  assert.match(theirTable([], { isPro: false }), /More needs Pro/)
  assert.doesNotMatch(theirTable([show], { isPro: false, isFromApp: true }), /\bPro\b/)
})
