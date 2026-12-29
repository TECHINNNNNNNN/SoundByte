import test from 'node:test'
import assert from 'node:assert/strict'
import { PHOTOS } from '../places/places.ts'
import { fit } from './fit.ts'

const windows = [
  [1440, 790], [1536, 730], [1920, 950], [2560, 1080], [1180, 820], [1024, 768], [900, 900], // computers and tablets
  [390, 664], [360, 640], [375, 553], [430, 740], [360, 760], [320, 568], [768, 1024], // held upright
  [844, 340], [667, 320], // phones on their side
]

test('upright windows get the tall photo', () => {
  assert.equal(fit(390, 664).name, 'tall')
  assert.equal(fit(768, 1024).name, 'tall')
  assert.equal(fit(1024, 768).name, 'wide')
  assert.equal(fit(844, 340).name, 'wide')
})

test('nothing you need is ever cut off', () => {
  for (const [across, high] of windows) {
    const { name, scale, left, top, height } = fit(across, high)
    const { keep } = PHOTOS[name]
    const size = `${across}x${high}`
    assert.ok(left + keep.left * scale >= -0.01, `${size}, left`)
    assert.ok(left + keep.right * scale <= across + 0.01, `${size}, right`)
    assert.ok(top + keep.top * scale >= -0.01, `${size}, top`)
    assert.ok(top + keep.bottom * scale <= height + 0.01, `${size}, bottom`)
  }
})

test('the photo fills the windows of normal computers and you never scroll there', () => {
  const { w, h } = PHOTOS.wide
  for (const [across, high] of [[1440, 790], [1366, 650], [1536, 730], [1920, 960], [1180, 746]]) {
    const { scale, left, top, height } = fit(across, high)
    const size = `${across}x${high}`
    assert.ok(left <= 0 && left + w * scale >= across - 0.01, size)
    assert.ok(top <= 0 && top + h * scale >= high - 0.01, size)
    assert.equal(height, high)
  }
})

test('only phones and upright tablets scroll', () => {
  assert.ok(fit(375, 553).height > 553)
  assert.ok(fit(844, 340).height > 340)
  assert.equal(fit(1920, 950).height, 950)
})
