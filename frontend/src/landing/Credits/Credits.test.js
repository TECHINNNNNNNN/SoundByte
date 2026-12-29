import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const credits = readFileSync(new URL('./Credits.tsx', import.meta.url), 'utf8')

test('the handwriting is credited the way its license asks', () => {
  const needed = [
    'CSAFE Handwriting Database',
    'https://doi.org/10.25380/iastate.10062203.v2',
    'Amy Crawford',
    'Anyesha Ray',
    'Alicia Carriquiry',
    'James Kruse',
    'Marc Peterson',
    'https://creativecommons.org/licenses/by/4.0/',
    'recolored',
  ]
  for (const words of needed) assert.ok(credits.includes(words), `"${words}" is missing`)
})
