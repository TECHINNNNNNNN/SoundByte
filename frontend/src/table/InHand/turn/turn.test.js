import test from 'node:test'
import assert from 'node:assert/strict'
import { turn } from './turn.ts'

const to = (path) => ({ path, content: path })
const brief = (sheets) =>
  sheets.map(({ path, isFirst, isLeaving }) => `${path}${isFirst ? ', first' : ''}${isLeaving ? ', leaving' : ''}`)

test('a sheet is picked up from the table and put back', () => {
  const held = turn([], to('show'))
  assert.deepEqual(brief(held), ['show, first'])
  assert.deepEqual(brief(turn(held, null)), ['show, first, leaving'])
})

test('the next sheet lies on top of the one before', () => {
  assert.deepEqual(brief(turn(turn([], to('show')), to('episodes'))), ['show, first, leaving', 'episodes'])
})

test('a sheet that is still leaving comes back on top, and only once', () => {
  const next = turn(turn([], to('show')), to('episodes'))
  assert.deepEqual(brief(turn(next, to('show'))), ['episodes, leaving', 'show'])
})

test('after everything is put back, the next one comes from the table again', () => {
  const putBack = turn(turn([], to('show')), null)
  assert.deepEqual(brief(turn(putBack, to('order'))), ['show, first, leaving', 'order, first'])
})
