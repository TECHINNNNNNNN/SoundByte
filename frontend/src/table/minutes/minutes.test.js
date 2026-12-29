import test from 'node:test'
import assert from 'node:assert/strict'
import { minutes } from './minutes.ts'

test('writes seconds as a clock does', () => {
  assert.equal(minutes(0), '0:00')
  assert.equal(minutes(65), '1:05')
  assert.equal(minutes(612), '10:12')
})
