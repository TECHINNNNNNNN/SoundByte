import test from 'node:test'
import assert from 'node:assert/strict'
import { passwordProblem } from './passwordProblem.js'

test('8 to 72 characters are fine', () => {
  assert.equal(passwordProblem('a'.repeat(8)), null)
  assert.equal(passwordProblem('a'.repeat(72)), null)
})

test('refuses shorter and longer ones', () => {
  assert.match(passwordProblem('a'.repeat(7)), /at least 8/)
  assert.match(passwordProblem('a'.repeat(73)), /too long/)
})

test('counts bytes, because a Thai letter takes three', () => {
  assert.equal(passwordProblem('ก'.repeat(24)), null)
  assert.match(passwordProblem('ก'.repeat(25)), /too long/)
})
