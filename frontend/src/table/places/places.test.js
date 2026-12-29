import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { PHOTOS, BILLS, ORDER_BOOK, COVER, SLIP } from './places.ts'

const photo = { wide: 'table.webp', tall: 'table-tall.webp' }

for (const [scene, { w, h, keep }] of Object.entries(PHOTOS)) {
  test(`the ${scene} photo is as big as the page thinks, and under 1 MB`, () => {
    const file = readFileSync(new URL(`../Table/${photo[scene]}`, import.meta.url))
    // a WebP file keeps its width and height in bytes 26 to 29
    assert.equal(file.readUInt16LE(26) & 0x3fff, w * 2)
    assert.equal(file.readUInt16LE(28) & 0x3fff, h * 2)
    assert.ok(file.length < 1_000_000)
  })

  test(`everything you can read on the ${scene} photo lies in the part that is never cut off`, () => {
    const places = [ORDER_BOOK[scene], COVER[scene], SLIP[scene], ...(scene === 'wide' ? BILLS : [])]
    for (const { at } of places) {
      at.forEach((n, i) => {
        const [least, most] = i % 2 ? [keep.top, keep.bottom] : [keep.left, keep.right]
        assert.ok(n >= least && n <= most, `${n} is outside ${least} to ${most}`)
      })
    }
  })
}
