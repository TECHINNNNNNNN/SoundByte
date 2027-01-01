import test from 'node:test'
import assert from 'node:assert/strict'
import { splitLinks } from './splitLinks.ts'

test('it takes the links out of a line', () => {
  assert.deepEqual(splitLinks('Write to [me](mailto:me@shop.test) or read [this](https://shop.test/a) first'), [
    { text: 'Write to ' },
    { text: 'me', link: 'mailto:me@shop.test' },
    { text: ' or read ' },
    { text: 'this', link: 'https://shop.test/a' },
    { text: ' first' },
  ])
})

test('a line without links stays whole, also with brackets in it', () => {
  assert.deepEqual(splitLinks('Techin (Boom), in Bangkok'), [{ text: 'Techin (Boom), in Bangkok' }])
})
