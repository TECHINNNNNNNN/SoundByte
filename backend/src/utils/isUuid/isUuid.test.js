import test from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { isUuid } from './isUuid.js'

test('knows a real one', () => {
  assert.equal(isUuid(randomUUID()), true)
})

test('anything else is not an id', () => {
  const id = randomUUID()
  for (const other of ['', '1', `${id}0`, `${id}\n`, id.toUpperCase(), id.replaceAll('-', ''), '../../admin', null, 7, [id], { not: id }]) {
    assert.equal(isUuid(other), false, JSON.stringify(other))
  }
})
