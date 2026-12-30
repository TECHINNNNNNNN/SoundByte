import test from 'node:test'
import assert from 'node:assert/strict'
import { createCanvas, loadImage } from '@napi-rs/canvas'
import { paintBill } from './paintBill.js'

async function pixels(bill) {
  const image = await loadImage(await paintBill(bill))
  const ctx = createCanvas(image.width, image.height).getContext('2d')
  ctx.drawImage(image, 0, 0)
  return (x, y, width, height) => ctx.getImageData(x, y, width, height).data
}

// How many of these pixels are nearly black
const dark = data => data.filter((value, i) => i % 4 === 0 && value < 70).length

test('writes on the bill, and leaves the rest of the photo alone', async () => {
  const empty = await pixels({ name: ' ' })
  const written = await pixels({ name: 'Serie A this week' })
  const name = [120, 860, 700, 110]
  assert.equal(dark(empty(...name)), 0)
  assert.ok(dark(written(...name)) > 1000)
  assert.deepEqual(written(0, 0, 1200, 760), empty(0, 0, 1200, 760))
})

test('keeps very long names and hooks on the paper', async () => {
  const long = 'ข่าวเทคโนโลยีที่เกิดขึ้นทั่วโลก '.repeat(8)
  const empty = await pixels({ name: ' ' })
  const written = await pixels({ name: long, hook: long, facts: [long, long] })
  const beside = [1120, 860, 80, 640]
  const before = empty(...beside)
  assert.ok(written(...beside).every((value, i) => Math.abs(value - before[i]) < 60))
})
