import test from 'node:test'
import assert from 'node:assert/strict'
import { namedAfter } from './namedAfter.ts'

const long = 'Move the Thai football show to Sunday at 8:30, make it 2 minutes, and call it Football test'
const asked = (content, role = 'user') => ({ id: 'a', role, content })

test('gives the whole question, also when the name is only its start', () => {
  assert.deepEqual(namedAfter({ title: long.slice(0, 80), messages: [asked(`${long} `)] }), { id: 'a', text: long })
  assert.deepEqual(namedAfter({ title: 'ราคาทองวันนี้', messages: [asked('ราคาทองวันนี้')] }), { id: 'a', text: 'ราคาทองวันนี้' })
})

test('leaves chats alone that have another name', () => {
  assert.equal(namedAfter({ title: 'New Chat 12/3/2026 12:00 PM', messages: [asked('yo')] }), null)
  assert.equal(namedAfter({ title: 'yo', messages: [asked('yo', 'assistant')] }), null)
  assert.equal(namedAfter({ title: 'yo', messages: [] }), null)
})
