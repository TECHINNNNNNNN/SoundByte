import test from 'node:test'
import assert from 'node:assert/strict'
import { inboxKey } from './inboxKey.js'

test('Gmail spellings that reach one inbox are the same', () => {
  for (const email of ['ann.lee@gmail.com', 'annlee@gmail.com', 'A.n.n.Lee+news@Gmail.com', ' annlee@googlemail.com ']) {
    assert.equal(inboxKey(email), 'annlee@gmail.com')
  }
})

test('dots count everywhere else, but not capitals or a +', () => {
  assert.equal(inboxKey('Ann.Lee+news@work.co'), 'ann.lee@work.co')
  assert.notEqual(inboxKey('ann.lee@work.co'), inboxKey('annlee@work.co'))
})

test('different people stay different', () => {
  assert.notEqual(inboxKey('ann@gmail.com'), inboxKey('bob@gmail.com'))
  assert.notEqual(inboxKey('ann@gmail.com'), inboxKey('ann@work.co'))
})

test("doesn't trip over something that isn't an address", () => {
  assert.equal(inboxKey('nonsense'), 'nonsense')
  assert.equal(inboxKey(''), '')
})
