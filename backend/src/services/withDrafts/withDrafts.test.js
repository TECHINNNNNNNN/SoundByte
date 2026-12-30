import test from 'node:test'
import assert from 'node:assert/strict'
import { withDrafts } from './withDrafts.js'

const wrote = (id, draft) => ({ id, role: 'assistant', content: 'Serie A', metadata: { draft } })

test('leaves normal messages alone, without what the model may not see', () => {
  const said = { id: 'a', role: 'user', content: 'Hi', metadata: null, audioUrl: null }
  assert.deepEqual(withDrafts([said], []), [{ role: 'user', content: 'Hi' }])
})

test('gives a draft back as the tool call it was, with its result', () => {
  const draft = { title: 'Serie A', audioLength: 5 }
  const [call, result] = withDrafts([wrote('b', draft)], [])

  assert.deepEqual(call.content[0], { type: 'tool-call', toolCallId: 'draft_b', toolName: 'draftShow', input: draft })
  assert.equal(result.role, 'tool')
  assert.equal(result.content[0].toolCallId, 'draft_b') // OpenAI refuses a call without its result
})

test('gives a change back with the number the show has now', () => {
  const change = { showId: 'x', audioLength: 2 }
  const [call] = withDrafts([wrote('c', change)], [{ id: 'new' }, { id: 'x' }])
  assert.equal(call.content[0].toolName, 'changeShow')
  assert.deepEqual(call.content[0].input, { show: 2, audioLength: 2 })
})

test('says so when that show was thrown away', () => {
  const [said, ...rest] = withDrafts([wrote('d', { showId: 'x', audioLength: 2 })], [{ id: 'new' }])
  assert.match(said.content, /gone/)
  assert.deepEqual(rest, [])
})
