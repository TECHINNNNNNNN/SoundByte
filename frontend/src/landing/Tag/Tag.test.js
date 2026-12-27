import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const css = readFileSync(new URL('./Tag.module.css', import.meta.url)).toString()
const [laptop, phone] = css.split('@media (max-aspect-ratio: 5/6)')

const blockOf = (text, name) => text.match(new RegExp(`\\.${name} \\{(\\s*--x[^}]*)\\}`))[1]
const spot = (block) => Object.fromEntries([...block.matchAll(/--(\w): ([\d.]+);/g)].map(([, name, value]) => [name, Number(value)]))

test('the tag swings around the middle of the screw, on laptops and phones', () => {
  const screw = spot(blockOf(laptop, 'screw'))
  const tag = spot(blockOf(laptop, 'tag'))
  const [left, top] = css.match(/transform-origin: ([\d.]+)% ([\d.]+)%/).slice(1).map((n) => n / 100)

  for (const size of [tag, { ...tag, ...spot(blockOf(phone, 'tag')) }]) {
    // less than one pixel of the photo apart
    assert.ok(Math.abs(size.x + size.w * left - (screw.x + screw.w / 2)) < 1)
    assert.ok(Math.abs(size.y + size.h * top - (screw.y + screw.h / 2)) < 1)
  }
})
