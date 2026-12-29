import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const read = (name) => readFileSync(new URL(name, import.meta.url))
const css = read('./useFilm.module.css').toString()

// every film, and the width and height of the photo it starts on
const FILMS = [
  ['from-wall.mp4', 3840, 2560],
  ['from-wall-to-log-in.mp4', 3840, 2560],
  ['from-board.mp4', 2688, 1520],
]

for (const [name, photoWidth, photoHeight] of FILMS) {
  const film = read(`./${name}`)

  test(`${name} is as wide as its place, and covers the photo it starts on`, () => {
    // the picture's width and height are the last 8 bytes of the "tkhd" box, which is 92 bytes long
    const end = film.indexOf('tkhd') - 4 + 92
    const [width, height] = [film.readUInt16BE(end - 8), film.readUInt16BE(end - 4)]
    const tooTall = height - (width * photoHeight) / photoWidth
    assert.ok(css.includes(`width: ${width}px;`))
    assert.ok(tooTall >= 0 && tooTall < 3, `${tooTall} pixels too tall`)
  })

  test(`the colours of ${name} are marked the same way as the photos, or Chrome shows them paler`, () => {
    const srgb = 13
    assert.equal(film.readUInt16BE(film.indexOf('nclx') + 6), srgb)
  })

  test(`${name} is under 2 MB`, () => {
    assert.ok(film.length < 2_000_000)
  })
}
