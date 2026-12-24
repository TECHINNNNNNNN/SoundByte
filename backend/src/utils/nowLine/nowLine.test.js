import test from 'node:test'
import assert from 'node:assert/strict'
import { nowLine } from './nowLine.js'

test('says the day and the time, both in UTC', () => {
  assert.match(nowLine(new Date('2026-12-25T06:05:00+07:00')), /24 December 2026 \(UTC\)\. The time is 23:05 UTC\.$/)
})
