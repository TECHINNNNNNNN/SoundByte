import test from 'node:test'
import assert from 'node:assert/strict'
import { startingLanguage } from './startingLanguage.ts'

test('starts in Thai for Thai people, wherever they are, and for anyone in Thailand', () => {
  assert.equal(startingLanguage('th-TH', 'Europe/Berlin'), 'thai')
  assert.equal(startingLanguage('th', 'Asia/Bangkok'), 'thai')
  assert.equal(startingLanguage('en-US', 'Asia/Bangkok'), 'thai')
})

test('starts in English for everyone else', () => {
  assert.equal(startingLanguage('en-US', 'America/New_York'), 'english')
  assert.equal(startingLanguage('', 'UTC'), 'english')
})
