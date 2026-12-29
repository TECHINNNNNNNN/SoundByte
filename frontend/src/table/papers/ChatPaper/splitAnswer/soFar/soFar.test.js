import test from 'node:test'
import assert from 'node:assert/strict'
import { soFar } from './soFar.ts'

test('keeps back a word until the next one starts', () => {
  assert.equal(soFar('Gold fe'), 'Gold ')
  assert.equal(soFar('Gold fell '), 'Gold fell ')
  assert.equal(soFar('Gold'), '')
  assert.equal(soFar(''), '')
})

test('does the same in Thai, which has no spaces', () => {
  assert.equal(soFar('ราคาทองวัน'), 'ราคาทอง')
})

test('keeps back bold words and links until they are whole', () => {
  for (const half of ['*', '**', '**Eur', '**Europe*', '[', '[AP', '[AP]', '[AP](', '[AP](https://apnews.com/a']) {
    assert.equal(soFar(`He said ${half}`), 'He said ', half)
    assert.equal(soFar(`He said (${half}`), 'He said ', half)
  }
})

test("shows brackets that aren't a link", () => {
  assert.equal(soFar('He [Trump] said so'), 'He [Trump] said ')
})
