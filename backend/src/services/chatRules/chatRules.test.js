import test from 'node:test'
import assert from 'node:assert/strict'
import { chatRules } from './chatRules.js'

test('says what day it is, or it looks up old news', () => {
  assert.match(chatRules(new Date('2026-12-29T05:00:00Z')), /29 December 2026/)
})
