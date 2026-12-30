import test from 'node:test'
import assert from 'node:assert/strict'
import { handwriting } from './handwriting.js'

const read = parts => parts.map(part => part === ' ' ? ' ' : part.letters.map(({ sign }) => sign).join(''))

test('keeps every letter, and splits Thai into words', () => {
  assert.deepEqual(read(handwriting('Serie A')), ['Serie', ' ', 'A'])
  assert.deepEqual(read(handwriting('แพนด้าขาว')), ['แพนด้า', 'ขาว'])
})

test('never takes a Thai mark off its letter', () => {
  const [word] = handwriting('ที่')
  assert.deepEqual(word.letters.map(({ sign }) => sign), ['ที่'])
})

test('writes no two letters the same, but the same text the same way', () => {
  const [word] = handwriting('oooo')
  assert.equal(new Set(word.letters.map(({ lean }) => lean)).size, 4)
  assert.deepEqual(handwriting('oooo'), handwriting('oooo'))
})

test('stays close to the line', () => {
  for (const word of handwriting('a long line about nothing at all').filter(part => part !== ' ')) {
    assert.ok(Math.abs(word.hop) < 0.1)
    for (const { hop, lean } of word.letters) assert.ok(Math.abs(hop) <= 0.03 && Math.abs(lean) <= 1.4)
  }
})
