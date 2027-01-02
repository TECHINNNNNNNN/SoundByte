import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { cleanPath } from './cleanPath.ts'

const app = readFileSync(new URL('../../App.tsx', import.meta.url)).toString()
const paths = [...app.matchAll(/path="(\/[^"]*)"/g)].map(([, path]) => path)

test('no show or chat can be recognised, on any page we have', () => {
  const withNumbers = paths.filter((path) => path.includes(':'))
  assert.ok(withNumbers.length >= 4)
  for (const path of withNumbers) {
    const cleaned = cleanPath(path.replaceAll(/:\w+/g, 'cm5x7secret'))
    assert.ok(!cleaned.includes('secret'), cleaned)
  }
})

test('it still says which page it was', () => {
  assert.equal(cleanPath('/digest/cm5x7/change'), '/digest/one/change')
  assert.equal(cleanPath('/playground/chat/cm5x7'), '/playground/chat/one')
})

test('pages without a number stay as they are', () => {
  for (const path of paths.filter((path) => !path.includes(':'))) assert.equal(cleanPath(path), path)
})
