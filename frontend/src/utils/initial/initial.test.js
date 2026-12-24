import test from 'node:test'
import assert from 'node:assert/strict'
import { initial } from './initial.ts'

test('a normal name', () => {
  assert.equal(initial('ann lee'), 'A')
  assert.equal(initial(' éva'), 'É')
})

test('a name that starts with an emoji', () => {
  assert.equal(initial('😀 Ann'), '😀')
  assert.equal(initial('🇹🇭 Tun'), '🇹🇭')
  assert.equal(initial('👩‍💻 Eve'), '👩‍💻')
})

test('no name', () => {
  assert.equal(initial(''), '')
})
