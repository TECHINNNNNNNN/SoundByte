import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const css = readFileSync(new URL('./Awning.module.css', import.meta.url)).toString()
const number = (pattern) => Number(css.match(pattern)[1])

// where the free edge of the canvas is in canvas.webp, measured from its top
const HIGHEST = 151
const LOWEST = 193

test('the canvas always covers the top of the wall downstairs, but never the nails of the board', () => {
  const wall = number(/\.awning \{[^}]*height: calc\((\d+) \*/)
  const top = number(/\.canvas \{\s*top: calc\((\d+) \*/)
  const pipe = -number(/transform-origin: 50% calc\((-\d+) \*/)
  const [longest, shortest] = [...css.matchAll(/scale: 1 ([\d.]+);/g)].map(([, scale]) => Number(scale))
  const [low, high] = [...css.matchAll(/scaleY\(([\d.]+)\)/g)].map(([, scale]) => Number(scale))
  const edge = (y, scale) => top - pipe + (y + pipe) * scale

  assert.ok(edge(HIGHEST, shortest * low) > wall)
  // the nails are at least 125 below the top of the wall, whatever the window
  assert.ok(edge(LOWEST, longest * high) < wall + 125)
})
