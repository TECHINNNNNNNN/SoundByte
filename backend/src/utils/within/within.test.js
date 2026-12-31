import test from 'node:test'
import assert from 'node:assert/strict'
import { within } from './within.js'

test('passes on the answer, or what went wrong', async () => {
  assert.equal(await within(1000, Promise.resolve('hi')), 'hi')
  await assert.rejects(within(1000, Promise.reject(new Error('broken'))), /broken/)
})

test('gives up when the answer takes too long', async () => {
  await assert.rejects(within(10, new Promise(() => {})), /No answer after 10 ms/)
})
