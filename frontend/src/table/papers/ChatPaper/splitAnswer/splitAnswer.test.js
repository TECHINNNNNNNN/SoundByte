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

test('drops the brackets around links, but no others', () => {
  const read = (answer) => splitAnswer(answer)[0].map(({ text }) => text).join('')
  assert.equal(read('It fell ([AP](https://ap.com/a)).'), 'It fell AP.')
  assert.equal(read('It fell ([AP](https://ap.com/a), [BBC](https://bbc.com/b)).'), 'It fell AP, BBC.')
  assert.equal(read('It fell (a bit).'), 'It fell (a bit).')
})

test('drops the marks of titles and lists', () => {
  assert.deepEqual(splitAnswer('### Today\n- one\n* two'), [[{ text: 'Today' }], [{ text: 'one' }], [{ text: 'two' }]])
})

test('an answer that is still coming only ever gets longer, and never shows its marks', () => {
  const answer =
    '**Two things** happened.\n\n- Gold fell on *Monday*, says [AP](https://apnews.com/a). \n- ทองไทยลง **100 บาท** ([TNN](https://tnn.co/b))\n\nWant a podcast?'
  const read = (all) => all.map((parts) => parts.map(({ text }) => text).join('')).join('\n')
  const whole = read(splitAnswer(answer))

  for (let i = 0; i <= answer.length; i++) {
    const now = read(splitAnswer(answer.slice(0, i), true))
    assert.ok(whole.startsWith(now), `after ${i} letters it shows: ${now}`)
    assert.doesNotMatch(now, /\*\*|\[|\]\(|https/)
  }
})

test('never makes a link of anything but a web address', () => {
  assert.deepEqual(splitAnswer('[x](javascript:alert(1))'), [[{ text: '[x](javascript:alert(1))' }]])
})
