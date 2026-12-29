import test from 'node:test'
import assert from 'node:assert/strict'
import { isBare, nextState, pickedUp } from './pickedUp.ts'

test('counts the papers you pick up one after the other', () => {
  const show = nextState('/dashboard', null)
  assert.deepEqual(show, { keepPlace: true, papers: 1 })
  assert.equal(nextState('/digest/1', show).papers, 2)
  assert.equal(pickedUp('/digest/1/episodes', nextState('/digest/1', show)), 2)
})

test('without a paper it always counts as zero', () => {
  assert.equal(pickedUp('/dashboard', { papers: 3 }), 0)
  assert.equal(nextState('/login', { problem: 'x' }).papers, 1)
})

test('knows the bare table and book however someone types the address', () => {
  for (const typed of ['/dashboard', '/dashboard/', '/Dashboard', '/login', '/register']) assert.equal(isBare(typed), true)
  for (const paper of ['/dashboard/new', '/digest/dashboard', '/profile', '/forgot-password']) {
    assert.equal(isBare(paper), false)
  }
})

test("doesn't guess when someone came straight to a paper", () => {
  assert.equal(pickedUp('/digest/1', null), undefined)
  assert.deepEqual(nextState('/digest/1', null), { keepPlace: true })
})
