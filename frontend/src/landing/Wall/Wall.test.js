import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const read = (name) => readFileSync(new URL(name, import.meta.url))
const css = read('./Wall.module.css').toString()
const page = read('./Wall.tsx').toString()

// a WebP file keeps its width and height in bytes 26 to 29
const shape = (photo) => (photo.readUInt16LE(26) & 0x3fff) / (photo.readUInt16LE(28) & 0x3fff)

test('the page keeps the shape of both photos', () => {
  assert.match(css, /aspect-ratio: 3 \/ 2;/)
  assert.match(css, /aspect-ratio: 2 \/ 3;/)
  assert.equal(shape(read('./wall.webp')), 3 / 2)
  assert.equal(shape(read('./wall-tall.webp')), 2 / 3)
})

test('the photo and its size change at the same moment', () => {
  assert.ok(page.includes('(max-aspect-ratio: 5/6)'))
  assert.ok(css.includes('(max-aspect-ratio: 5/6)'))
})

test('each photo is under 1 MB', () => {
  for (const name of ['./wall.webp', './wall-tall.webp']) assert.ok(read(name).length < 1_000_000, name)
})
