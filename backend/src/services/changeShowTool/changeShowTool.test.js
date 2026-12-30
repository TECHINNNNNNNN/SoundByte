import test from 'node:test'
import assert from 'node:assert/strict'
import { changeShowTool } from './changeShowTool.js'

const nothing = {
  show: 1, startOver: false, title: null, searchQuery: null, mood: null, language: null, hosts: null, frequency: null,
  audioLength: null, weekday: null, time: null, isActive: null
}
const isFine = change => changeShowTool.inputSchema.safeParse({ ...nothing, ...change }).success

test('has nothing to execute, so the model can never change a show itself', () => {
  assert.equal(changeShowTool.execute, undefined)
})

test('has room for every change they can make by hand, and for nothing else', () => {
  assert.ok(isFine({ audioLength: 2, isActive: false, time: '08:30', weekday: 'friday' }))
  assert.ok(!isFine({ audioLength: 60 }))
  assert.ok(!isFine({ time: '25:00' }))
  assert.ok(!isFine({ show: 'Serie A' }))
})
