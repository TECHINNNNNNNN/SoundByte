import test from 'node:test'
import assert from 'node:assert/strict'
import { table } from '../table.js'
import { tableAfter } from './tableAfter.js'

const before = tableAfter(table, null)

test('stays the same when nothing was written down', () => {
  assert.deepEqual(Object.keys(before), ['serie-a', 'world', 'yaowarat'])
  assert.equal(before['serie-a'].weekday, 'tuesday')
})

test('a change touches one show and leaves the others', () => {
  const after = tableAfter(table, { showId: 'world', audioLength: 2, title: 'World news' })
  assert.deepEqual(after, { ...before, world: { ...before.world, audioLength: 2 } })
})

test('a show that is not weekly anymore has no day', () => {
  assert.equal(tableAfter(table, { showId: 'serie-a', frequency: 'daily' })['serie-a'].weekday, null)
})

test('a new show comes next to the others', () => {
  const after = tableAfter(table, { title: 'Gold', time: '06:30' })
  assert.deepEqual(after, { ...before, new: { title: 'Gold', time: '06:30', isActive: true } })
})
