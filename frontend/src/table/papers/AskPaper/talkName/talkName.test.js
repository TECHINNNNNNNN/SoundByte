import test from 'node:test'
import assert from 'node:assert/strict'
import { talkName } from './talkName.ts'

const createdAt = new Date(2026, 11, 3, 12, 0).toISOString()
const now = new Date(2026, 11, 29)

test('names a chat after its question', () => {
  assert.equal(talkName({ title: 'ราคาทองวันนี้', createdAt }, now), 'ราคาทองวันนี้')
})

test('gives old chats a name you can read', () => {
  assert.equal(talkName({ title: 'New Chat 12/3/2026 12:00 PM', createdAt }, now), 'A chat from Thu 3 Dec')
})
