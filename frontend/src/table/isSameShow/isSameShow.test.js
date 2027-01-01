import test from 'node:test'
import assert from 'node:assert/strict'
import { isSameShow } from './isSameShow.ts'

const football = { title: 'Serie A', searchQuery: 'Serie A results', audioLength: 5 }

test('a correction is still the same show', () => {
  assert.equal(isSameShow(football, { ...football, audioLength: 2 }), true)
  assert.equal(isSameShow(football, { ...football, title: 'Football' }), true)
  assert.equal(isSameShow(football, { ...football, searchQuery: 'Serie B results' }), true)
})

test('another name about something else is another show', () => {
  assert.equal(isSameShow(football, { ...football, title: 'Chess', searchQuery: 'Chess news' }), false)
})
