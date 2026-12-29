import test from 'node:test'
import assert from 'node:assert/strict'
import { ink } from './ink.ts'

const read = (written) => written.map((word) => (word === ' ' ? ' ' : word.letters.map(({ sign }) => sign).join(''))).join('')

test('no letter gets lost', () => {
  for (const text of ['Serie A this week', 'เรื่องเล่าเยาวราช ตอนที่ 2', 'Zoë 👩‍👩‍👧 & Søren', ' and more ', '', 'word '.repeat(80)]) {
    assert.equal(read(ink(text)), text)
  }
})

test('the same letter looks different each time, but a text always comes out the same', () => {
  const [word] = ink('eee')
  assert.equal(new Set(word.letters.map(({ style }) => style.transform)).size, 3)
  assert.deepEqual(ink('Serie A'), ink('Serie A'))
})

test('Thai is split into words, and a letter keeps its vowels and tone marks', () => {
  const written = ink('ราคาทองวันนี้')
  assert.ok(written.length > 1)
  assert.equal(written.at(-1).letters.at(-1).sign, 'นี้')
})

test('a long text is written word by word', () => {
  assert.ok(ink('word '.repeat(80)).every((word) => word === ' ' || word.letters.length === 1))
})

test('what is already there stays the same when a text grows', () => {
  const words = 'word '.repeat(80)
  const whole = ink(words, true)
  for (const length of [5, 100, 200, 205, 300]) {
    const start = ink(words.slice(0, length), true)
    assert.deepEqual(start, whole.slice(0, start.length))
  }
})

test("a browser that can't split text still shows all of it", async (t) => {
  const { Segmenter } = Intl
  t.after(() => (Intl.Segmenter = Segmenter))
  delete Intl.Segmenter
  const old = await import('./ink.ts?old')
  assert.equal(read(old.ink('Serie A และราคาทองวันนี้')), 'Serie A และราคาทองวันนี้')
})
