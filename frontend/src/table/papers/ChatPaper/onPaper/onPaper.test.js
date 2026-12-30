import test from 'node:test'
import assert from 'node:assert/strict'
import { onPaper } from './onPaper.ts'

const show = {
  id: 'a', title: 'Serie A', searchQuery: 'Serie A results', mood: 'friends', language: 'thai', hosts: 'classic',
  frequency: 'weekly', audioLength: 5, timezone: 'Asia/Bangkok', preferredHour: 7, preferredMinute: 0,
  isActive: true, nextGenerationAt: '2027-01-04T00:00:00Z', // Monday 07:00 in Bangkok, and still Sunday in New York
}

test('a new show lies next to how it was written down before', () => {
  assert.deepEqual(onPaper({ title: 'B' }, { title: 'A' }, [show]), { now: { title: 'B' }, was: { title: 'A' } })
})

test('a change lies next to the show on the table, with its day where the show is made for', () => {
  const { now, was, show: found } = onPaper({ showId: 'a', audioLength: 2, isActive: false }, undefined, [show])
  assert.equal(found, show)
  assert.equal(was.weekday, 'monday')
  assert.equal(was.time, '07:00')
  assert.deepEqual(now, { ...was, audioLength: 2, isActive: false })
})

test('a daily show has no day of the week', () => {
  assert.equal(onPaper({ showId: 'a' }, undefined, [{ ...show, frequency: 'daily' }]).was.weekday, null)
})

test('is nothing when the show was thrown away', () => {
  assert.equal(onPaper({ showId: 'gone' }, undefined, [show]), null)
})
