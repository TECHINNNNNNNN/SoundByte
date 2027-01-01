import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const read = (path) => readFileSync(new URL(path, import.meta.url))
const css = read('./Stall.module.css').toString()
const page = read('./Stall.tsx').toString().replace(/\s+/g, ' ')
const [wide, tall] = css.split('@media (max-aspect-ratio: 23/20)')

const numbersOf = (text, name) => {
  const block = text.match(new RegExp(`\\.${name} \\{([^}]*)\\}`))[1]
  return Object.fromEntries([...block.matchAll(/--(\w): (\d+);/g)].map(([, key, value]) => [key, Number(value)]))
}

// a WebP file keeps its width and height in bytes 26 to 29
const size = (photo) => [photo.readUInt16LE(26) & 0x3fff, photo.readUInt16LE(28) & 0x3fff]

// the cardboard and the paper note, measured in the photos
const PLACES = {
  wide: { text: wide, comeIn: [190, 940, 1200, 1180], privacy: [1245, 1205, 1530, 1300] },
  tall: { text: tall, comeIn: [150, 1100, 1370, 1300], privacy: [80, 2225, 960, 2375] },
}

for (const [name, { text, ...places }] of Object.entries(PLACES)) {
  test(`on the ${name} photo "Come in" lies on the sign and "Privacy" on the note`, () => {
    for (const [link, [left, top, right, bottom]] of Object.entries(places)) {
      const { x, y, w, h } = numbersOf(text, link)
      assert.ok(x >= left && x + w <= right, link)
      assert.ok(y >= top && y + h <= bottom, link)
    }
  })
}

test('the page knows the size of both photos, and they are under 1 MB', () => {
  assert.deepEqual(size(read('./stall.webp')), [2688, 1520])
  assert.deepEqual(size(read('./stall-tall.webp')), [1520, 2688])
  for (const name of ['./stall.webp', './stall-tall.webp']) assert.ok(read(name).length < 1_000_000, name)
})

test('the photo and its size change at the same moment', () => {
  assert.ok(page.includes('(max-aspect-ratio: 23/20)'))
  assert.ok(tall)
})

test('Google finds the name, what it does and why it asks for your data', () => {
  assert.ok(page.includes('<h1>Patongko</h1>'))
  assert.ok(page.includes('Pick a topic and get a short podcast about it in your inbox every day, week or month.'))
  assert.ok(page.includes('If you log in with Google, I get your name, email, picture and account number.'))
  assert.ok(page.includes('to="/privacy"'))
})

test('the sign and the privacy page say the same about Google', () => {
  const paper = read('../../book/papers/PrivacyPaper/privacyWords/privacyWords.json').toString()
  assert.match(paper, /name, email, picture and account number/)
})
