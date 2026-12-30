import test from 'node:test'
import assert from 'node:assert/strict'
import { ownThread } from './ownThread.js'

test('gives every email an ID of its own', () => {
  const [first, second] = [ownThread(), ownThread()].map(headers => headers['X-Entity-Ref-ID'])
  assert.ok(first)
  assert.notEqual(first, second)
})

test('keeps the ID it was given, for an email that may be tried again', () => {
  assert.deepEqual(ownThread('episode-1'), { 'X-Entity-Ref-ID': 'episode-1' })
})
