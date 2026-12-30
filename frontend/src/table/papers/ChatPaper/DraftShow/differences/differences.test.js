import test from 'node:test'
import assert from 'node:assert/strict'
import { differences } from './differences.ts'

const was = { title: 'Serie A', audioLength: 5, time: '07:00', isActive: true }

test('keeps only what changed', () => {
  assert.deepEqual(differences(was, { ...was, audioLength: 2, isActive: false }), { audioLength: 2, isActive: false })
})

test('is empty when nothing did', () => {
  assert.deepEqual(differences(was, { ...was }), {})
})
