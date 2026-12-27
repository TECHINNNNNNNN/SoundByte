import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const css = readFileSync(new URL('./Prices.module.css', import.meta.url)).toString()
const [wide, tall] = css.split('@media (max-aspect-ratio: 5/6)')

const numbersOf = (text, name) => {
  const block = text.match(new RegExp(`\\.${name} \\{([^}]*)\\}`))[1]
  return Object.fromEntries([...block.matchAll(/--([\w-]+): (\d+);/g)].map(([, key, value]) => [key, Number(value)]))
}

const inside = (small, big) =>
  small.x >= big.x && small.y >= big.y && small.x + small.w <= big.x + big.w && small.y + small.h <= big.y + big.h

const apart = (a, b) => a.x + a.w <= b.x || a.y + a.h <= b.y

for (const [name, text] of [['wide', wide], ['tall', tall]]) {
  test(`on the ${name} board each plan has its own part, with its bell inside`, () => {
    const board = numbersOf(text, 'board')
    const photo = { x: 0, y: 0, w: board['photo-w'], h: board['photo-h'] }
    const plans = [numbersOf(text, 'free'), numbersOf(text, 'pro')]

    for (const plan of plans) {
      const bell = { x: plan['bell-x'], y: plan['bell-y'], w: plan['bell-w'], h: plan['bell-h'] }
      assert.ok(inside(plan, photo))
      assert.ok(inside(bell, plan))
    }
    assert.ok(apart(...plans))
  })
}
