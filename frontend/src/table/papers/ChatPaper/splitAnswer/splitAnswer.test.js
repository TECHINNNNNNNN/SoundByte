import test from 'node:test'
import assert from 'node:assert/strict'
import { splitAnswer } from './splitAnswer.ts'

test('splits an answer into paragraphs', () => {
  assert.deepEqual(splitAnswer('First.\n\nSecond.\n'), [[{ text: 'First.' }], [{ text: 'Second.' }]])
})

test('reads bold words and links', () => {
  assert.deepEqual(splitAnswer('The **moon** in [Nature](https://example.com/a?b=1).'), [
    [
      { text: 'The ' },
      { text: 'moon', isBold: true },
      { text: ' in ' },
      { text: 'Nature', link: 'https://example.com/a?b=1' },
      { text: '.' },
    ],
  ])
})

test('drops the marks of titles and lists', () => {
  assert.deepEqual(splitAnswer('### Today\n- one\n* two'), [[{ text: 'Today' }], [{ text: 'one' }], [{ text: 'two' }]])
})

test('never makes a link of anything but a web address', () => {
  assert.deepEqual(splitAnswer('[x](javascript:alert(1))'), [[{ text: '[x](javascript:alert(1))' }]])
})
