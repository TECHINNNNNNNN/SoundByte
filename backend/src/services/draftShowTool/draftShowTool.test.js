import test from 'node:test'
import assert from 'node:assert/strict'
import { draftShowTool } from './draftShowTool.js'

const show = {
  title: 'Serie A', searchQuery: 'Serie A gossip', mood: 'spicy', language: 'thai', hosts: 'classic',
  frequency: 'weekly', weekday: 'monday', time: '07:00', audioLength: 5
}
const isFine = change => draftShowTool.inputSchema.safeParse({ ...show, ...change }).success

test('has nothing to execute, so the model can never order a show itself', () => {
  assert.equal(draftShowTool.execute, undefined)
})

test('only writes down shows that exist in the form too', () => {
  assert.ok(isFine({}))
  assert.ok(isFine({ weekday: null, time: null }))
  assert.ok(!isFine({ audioLength: 60 }))
  assert.ok(!isFine({ mood: 'angry' }))
  assert.ok(!isFine({ time: '7 am' }))
})
