import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const read = (name) => readFileSync(new URL(name, import.meta.url))
const video = read('./cat.mp4')
const css = read('./Cat.module.css').toString()
const number = (name) => Number(css.match(new RegExp(`${name}: (\\d+);`))[1])

test('the video is exactly as big as its spot on the photo', () => {
  // the picture's width and height are the last 8 bytes of the "tkhd" box, which is 92 bytes long
  const end = video.indexOf('tkhd') - 4 + 92
  assert.equal(video.readUInt16BE(end - 8), number('--w'))
  assert.equal(video.readUInt16BE(end - 4), number('--h'))
})

test('its colours are marked the same way as the photo, or Chrome shows them paler', () => {
  const srgb = 13
  assert.equal(video.readUInt16BE(video.indexOf('nclx') + 6), srgb)
})

test('it is under 2 MB', () => {
  assert.ok(video.length < 2_000_000)
})
