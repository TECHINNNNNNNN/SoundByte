import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { square, tall, wide } from './paper.ts'

// a WebP file keeps its width and height in bytes 26 to 29
const size = (file) => {
  const photo = readFileSync(new URL(`../../${file}`, import.meta.url))
  return { w: photo.readUInt16LE(26) & 0x3fff, h: photo.readUInt16LE(28) & 0x3fff }
}

for (const [name, paper, file] of [
  ['wide', wide, 'book.webp'],
  ['square', square, 'book-square.webp'],
  ['tall', tall, 'book-tall.webp'],
]) {
  test(`the outlines fit the ${name} photo of every page`, () => {
    for (const page of ['LogIn', 'SignUp']) assert.deepEqual(size(`${page}/${file}`), paper.photo)
    for (const [x, y] of [...paper.page, ...paper.back, ...(paper.paw?.withShadow ?? [])]) {
      assert.ok(x > 0 && x < paper.photo.w && y > 0 && y < paper.photo.h)
    }
  })
}

test('the page lands on the one left of the spine', () => {
  const right = (points) => Math.max(...points.map(([x]) => x))
  const left = (points) => Math.min(...points.map(([x]) => x))
  assert.ok(Math.abs(right(wide.back) - left(wide.page)) <= 1)
})
