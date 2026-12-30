import test from 'node:test'
import assert from 'node:assert/strict'
import { crossOut } from './crossOut.ts'

const read = (was, now) => crossOut(was, now).map(({ text, isOld }) => (isOld ? `-${text}-` : text)).join(' ')

test('crosses out only the word that changed', () => {
  assert.equal(
    read('Every Monday at 07:00, 5 minutes', 'Every Monday at 07:00, 10 minutes'),
    'Every Monday at 07:00 , -5- 10 minutes',
  )
  assert.equal(
    read('Every Monday at 07:00, 5 minutes', 'Every day at 08:30, 5 minutes'),
    'Every -Monday- day at -07:00- 08:30 , 5 minutes',
  )
})

test('a word that stays keeps its key', () => {
  const keyOf = (was, word) => crossOut(was, 'Every day, 10 minutes').find(({ text }) => text === word).key
  assert.equal(keyOf('Every day, 10 minutes', 'minutes'), keyOf('Every Monday, 5 minutes', 'minutes'))
})

test('can add words, take them away, or leave everything alone', () => {
  assert.equal(read('Spicy, Thai', 'Spicy, Thai, street voices'), 'Spicy , Thai , street voices')
  assert.equal(read('Spicy, Thai, street voices', 'Spicy, Thai'), 'Spicy , Thai -street- -voices-')
  assert.equal(read('', 'Spicy'), 'Spicy')
  assert.equal(read('Spicy', 'Spicy'), 'Spicy')
})
