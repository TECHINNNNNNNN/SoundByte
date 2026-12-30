import test from 'node:test'
import assert from 'node:assert/strict'
import { breakLines } from './breakLines.js'

// Every letter, space and the dots are 1 wide
const measured = text => text.split(/( )/).map(part => part === ' '
  ? { width: 1 }
  : { letters: [...part].map(sign => ({ sign, width: 1 })), width: part.length })

const broken = (text, width, most) => breakLines(measured(text), width, most, { sign: '…', width: 1 })
  .map(line => line.map(({ letters }) => letters?.map(({ sign }) => sign).join('') ?? ' ').join('').trimEnd())

test('goes on with the next line when a word no longer fits', () => {
  assert.deepEqual(broken('a keeper who scored', 8, 3), ['a keeper', 'who', 'scored'])
})

test('ends in dots when there is more than fits', () => {
  assert.deepEqual(broken('a keeper who scored', 9, 1), ['a keeper…'])
  assert.deepEqual(broken('a keeper who scored', 8, 1), ['a…'])
})

test('cuts a word that is wider than the line', () => {
  assert.deepEqual(broken('abcdefgh', 3, 3), ['abc', 'def', 'gh'])
  assert.deepEqual(broken('abcdefgh', 3, 2), ['abc', 'de…'])
})
