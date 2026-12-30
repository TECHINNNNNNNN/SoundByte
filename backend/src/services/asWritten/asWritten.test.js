import test from 'node:test'
import assert from 'node:assert/strict'
import { asWritten } from './asWritten.js'

const show = {
  id: 'secret', userId: 'secret', title: 'Serie A', searchQuery: 'Serie A results', mood: 'friends', language: 'thai',
  hosts: 'classic', frequency: 'weekly', audioLength: 5, timezone: 'Asia/Bangkok', preferredHour: 7,
  preferredMinute: 5, isActive: true, nextGenerationAt: new Date('2027-01-04T00:05:00Z')
}

test('uses the names the chat knows, and leaves the ids out', () => {
  assert.deepEqual(asWritten(show), {
    title: 'Serie A', searchQuery: 'Serie A results', mood: 'friends', language: 'thai', hosts: 'classic',
    frequency: 'weekly', weekday: 'monday', time: '07:05', audioLength: 5, isActive: true
  })
})

test('only a weekly show with a date has a day', () => {
  assert.equal(asWritten({ ...show, frequency: 'daily' }).weekday, null)
  assert.equal(asWritten({ ...show, nextGenerationAt: null }).weekday, null)
})
