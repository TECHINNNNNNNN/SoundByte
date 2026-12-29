import test from 'node:test'
import assert from 'node:assert/strict'
import { ink } from '../ink/ink.ts'
import { cutShort } from './cutShort.ts'

const read = (written) => written.map((word) => (word === ' ' ? ' ' : word.letters.map(({ sign }) => sign).join(''))).join('')
const short = (text, most) => read(cutShort(ink(text), most))

test('only whole words stay', () => {
  assert.equal(short('Old films and new ones', 8), 'Old films…')
  assert.equal(short('Old films and new ones', 10), 'Old films…')
  assert.equal(short('Old films and new ones', 11), 'Old films and…')
})

test('one very long word is cut itself, and something always stays', () => {
  assert.equal(short('Donaudampfschifffahrt', 5), 'Donau…')
  assert.equal(short('Donaudampfschifffahrt', 0), 'D…')
  assert.equal(short('', 5), '')
})
