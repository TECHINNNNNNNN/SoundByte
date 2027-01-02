import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const read = (path) => readFileSync(new URL(path, import.meta.url)).toString()
const css = read('./CookieNote.module.css')
const gate = read('../Gate/Gate.module.css').split('@media (max-aspect-ratio: 5/6)')[0]

const numbersOf = (text, name) => {
  const block = text.match(new RegExp(`\\.${name} \\{([^}]*)\\}`))[1]
  return Object.fromEntries([...block.matchAll(/--(\w): (\d+);/g)].map(([, key, value]) => [key, Number(value)]))
}

// where the words are, measured in the picture
const WORDS = {
  cookies: { left: 668, right: 850, top: 240, bottom: 314 },
  ok: { left: 530, right: 760, top: 355, bottom: 492 },
  no: { left: 918, right: 1124, top: 343, bottom: 486 },
}

for (const [name, { left, right, top, bottom }] of Object.entries(WORDS)) {
  test(`you can press the whole word "${name}"`, () => {
    const { x, y, w, h } = numbersOf(css, name)
    assert.ok(x <= left && x + w >= right)
    assert.ok(y <= top && y + h >= bottom)
  })
}

test('the three words have a place of their own', () => {
  const [cookies, ok, no] = ['cookies', 'ok', 'no'].map((name) => numbersOf(css, name))
  assert.ok(cookies.y + cookies.h <= ok.y && cookies.y + cookies.h <= no.y)
  assert.ok(ok.x + ok.w <= no.x)
})

test('on a computer the note stays below the links on the gate, in any shape of window', () => {
  const WIDTH = /width: min\((\d+)svh, (\d+)vw, max\((\d+)svh, (\d+)svh - ([\d.]+)vw\)\)/
  const [a, b, c, d, e] = css.match(WIDTH).slice(1).map((number) => Number(number) / 100)
  const hangs = Number(css.match(/\.up \{[^}]*translate\(var\(--left\), (\d+)%\)/)[1]) / 100
  const PAPER = 102 / 752 // above that, the picture is empty
  const { y, h } = numbersOf(gate, 'github')

  // the window is 1 high, and this wide
  for (let wide = 0.84; wide < 3.6; wide += 0.01) {
    const note = Math.min(a, b * wide, Math.max(c, d - e * wide)) * (752 / 1344) * (1 - hangs - PAPER)
    // the same sums as in Gate.module.css: the photo is centred on the gate, and the gate ends where the window does
    const gateHeight = Math.min(1, (wide * 1520) / 1960)
    const photoHeight = Math.max(gateHeight, (Math.min(wide, 2.085) * 1520) / 2688)
    const belowLinks = gateHeight / 2 - ((y + h) / 1520 - 0.5) * photoHeight
    assert.ok(note <= belowLinks, `${wide.toFixed(2)}: ${note.toFixed(4)} is higher than ${belowLinks.toFixed(4)}`)
  }
})
