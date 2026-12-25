import test from 'node:test'
import assert from 'node:assert/strict'
import { storyFacts } from './storyFacts.js'

test('says what day it is, and keeps the limits', () => {
  const rules = storyFacts(new Date('2026-12-31T23:00:00Z'))
  assert.match(rules, /Today is Thursday,? 31 December 2026/)
  assert.match(rules, /comes from the news you're given/)
  assert.match(rules, /never a real person/)
})
