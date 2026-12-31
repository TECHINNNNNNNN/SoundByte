import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const read = (path) => readFileSync(new URL(path, import.meta.url)).toString()
const css = read('./Gate.module.css')
const [wide, tall] = css.split('@media (max-aspect-ratio: 5/6)')

const numbersOf = (text, name) => {
  const block = text.match(new RegExp(`\\.${name} \\{([^}]*)\\}`))[1]
  return Object.fromEntries([...block.matchAll(/--(\w): (\d+);/g)].map(([, key, value]) => [key, Number(value)]))
}

// the part of each note with the three underlined words, measured in the photos
const NOTES = {
  wide: { text: wide, left: 400, right: 1460, top: 985, bottom: 1140 },
  tall: { text: tall, left: 200, right: 1310, top: 1400, bottom: 1610 },
}

for (const [name, { text, left, right, top, bottom }] of Object.entries(NOTES)) {
  test(`on the ${name} photo the links lie on the note, next to each other`, () => {
    const links = ['github', 'linkedin', 'privacy'].map((link) => numbersOf(text, link))
    for (const { x, y, w, h } of links) {
      assert.ok(x >= left && x + w <= right)
      assert.ok(y >= top && y + h <= bottom)
    }
    assert.ok(links[0].x + links[0].w <= links[1].x)
    assert.ok(links[1].x + links[1].w <= links[2].x)
  })
}

test('the board, the gate and the page agree on when the shop closes while you scroll', () => {
  const when = '@media (min-aspect-ratio: 1960/1520) and (prefers-reduced-motion: no-preference)'
  for (const file of [css, read('../Prices/Prices.module.css'), read('../Landing/Landing.module.css')]) {
    assert.ok(file.includes(when))
    assert.ok(file.includes('--closing'))
  }
})
