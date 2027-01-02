import test from 'node:test'
import assert from 'node:assert/strict'
import { titleOf } from './titleOf.ts'

test('a public page has its own title, also with a slash at the end', () => {
  assert.equal(titleOf('/about'), 'About Patongko')
  assert.equal(titleOf('/about/'), 'About Patongko')
  assert.match(titleOf('/'), /^Patongko: /)
})

test('a page behind the login gives nothing away', () => {
  assert.equal(titleOf('/digest/123/episodes'), 'Patongko')
})
