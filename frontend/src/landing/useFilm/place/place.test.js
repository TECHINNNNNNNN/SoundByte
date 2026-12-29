import test from 'node:test'
import assert from 'node:assert/strict'
import { place, FILLED } from './place.ts'

const WINDOWS = [
  [1440, 810],
  [1440, 900], // a MacBook in full screen
  [1180, 740], // an iPad on its side
  [1024, 768],
  [1920, 911], // Chrome on a normal Windows laptop
  [2200, 900],
].map(([width, height]) => ({ width, height }))

// the same sums as in Wall.module.css
const wallIn = ({ width, height }, scrolled = 0) => {
  const photo = Math.min(width, height * 2.085)
  return { left: (width - photo) / 2, width: photo, bottom: Math.min(height, (width * 2) / 3) - scrolled }
}

// the same sums as in Prices.module.css
const boardIn = ({ width, height }, scrolled = 0) => {
  const fits = Math.min(Math.max(height, 384), (width * 1520) / 1960)
  const tall = Math.max(fits, (Math.min(width, height * 2.085) * 1520) / 2688)
  const photo = (tall * 2688) / 1520
  return { left: (width - photo) / 2, width: photo, bottom: tall - scrolled }
}

// the same sums as in Book.module.css
const bookIn = ({ width, height }) => {
  const clamp = (min, value, max) => Math.max(min, Math.min(value, max))
  const pixel = Math.max(width / 2688, height / 1520)
  const left = clamp(width - pixel * 2688, Math.min(width / 2 - pixel * 1500, width - pixel * 2480), 0)
  const top = clamp(height - pixel * 1520, height / 2 - pixel * 775, 0)
  return { left, width: pixel * 2688, bottom: top + pixel * 1520 }
}

const near = (a, b) => Object.keys(a).forEach((key) => assert.ok(Math.abs(a[key] - b[key]) < 0.01, `${key}: ${a[key]}`))

for (const [name, startIn] of [
  ['wall', wallIn],
  ['board', boardIn],
]) {
  test(`it starts on the ${name} and ends on the book`, () => {
    for (const window of WINDOWS) {
      near(place(startIn(window), undefined, window, 0), startIn(window))
      near(place(startIn(window), bookIn(window), window, 1.3), bookIn(window))
    }
  })

  test(`while the camera turns away from the ${name} it fills the window, also when you had scrolled a little`, () => {
    for (const window of WINDOWS)
      for (const scrolled of [-60, 0, 60])
        for (let seconds = FILLED; seconds <= 1.3; seconds += 0.02) {
          const { left, bottom, width } = place(startIn(window, scrolled), bookIn(window), window, seconds)
          const where = `${window.width}x${window.height} after ${seconds.toFixed(2)} s`
          assert.ok(left < 0.01 && left + width > window.width - 0.01, `sides, ${where}`)
          assert.ok(bottom > window.height - 0.01, `bottom, ${where}`)
          // the photo of the book is a few pixels taller than 16:9; there the film repeats its top row
          assert.ok(bottom - (width * 1520) / 2688 < 0.01, `top, ${where}`)
        }
  })
}
