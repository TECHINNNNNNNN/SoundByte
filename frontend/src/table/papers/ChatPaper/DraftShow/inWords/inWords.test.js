import test from 'node:test'
import assert from 'node:assert/strict'
import { inWords } from './inWords.ts'

const draft = {
  mood: 'spicy',
  language: 'thai',
  hosts: 'street',
  frequency: 'weekly',
  weekday: 'monday',
  time: '07:00',
  audioLength: 10,
}

test('says how it sounds and when it comes', () => {
  assert.deepEqual(inWords(draft), ['Spicy, Thai, street voices', 'Every Monday at 07:00, 10 minutes', ''])
})

test('says it when the first one comes right away', () => {
  const lines = inWords({ ...draft, weekday: null, time: null })
  assert.deepEqual(lines.slice(1), ['Every week, 10 minutes', 'The first one right away'])
})

test('says it when a show is paused', () => {
  assert.equal(inWords({ ...draft, isActive: false })[2], 'Paused')
  assert.equal(inWords({ ...draft, isActive: true })[2], '')
})

test('leaves out what is not written yet, and waits with the day until it knows the time', () => {
  assert.deepEqual(inWords({}), ['', '', ''])
  assert.equal(inWords({ frequency: 'weekly', weekday: 'monday' })[1], '')
})
