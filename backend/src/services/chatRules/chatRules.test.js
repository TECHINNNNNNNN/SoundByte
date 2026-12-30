import test from 'node:test'
import assert from 'node:assert/strict'
import { chatRules } from './chatRules.js'

const rules = chatRules(new Date('2026-12-29T05:00:00Z'), 'There are no shows on their table yet.')

test('says what day it is, or it looks up old news', () => {
  assert.match(rules, /29 December 2026/)
})

test("ends with the person's own table, so the rest stays the same for everyone", () => {
  assert.ok(rules.endsWith('There are no shows on their table yet.'))
})
