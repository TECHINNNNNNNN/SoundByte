import test from 'node:test'
import assert from 'node:assert/strict'
import { isTable, nextState, pickedUp } from './pickedUp.ts'

test('counts the papers you pick up one after the other', () => {
  const show = nextState('/dashboard', null)
  assert.deepEqual(show, { keepPlace: true, papers: 1 })
  assert.equal(nextState('/digest/1', show).papers, 2)
  assert.equal(pickedUp('/digest/1/episodes', nextState('/digest/1', show)), 2)
})

test('the bare table always counts as zero', () => {
  assert.equal(pickedUp('/dashboard', { papers: 3 }), 0)
})

test('knows the bare table however someone types its address', () => {
  for (const typed of ['/dashboard', '/dashboard/', '/Dashboard']) assert.equal(isTable(typed), true)
  for (const paper of ['/dashboard/new', '/digest/dashboard', '/profile']) assert.equal(isTable(paper), false)
})

test("doesn't guess when someone came straight to a paper", () => {
  assert.equal(pickedUp('/digest/1', null), undefined)
  assert.deepEqual(nextState('/digest/1', null), { keepPlace: true })
})
