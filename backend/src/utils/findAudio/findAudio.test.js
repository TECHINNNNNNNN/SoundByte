import test from 'node:test'
import assert from 'node:assert/strict'
import { findAudio } from './findAudio.js'

test('finds the audio, however deep it is', () => {
  const audio = { type: 'audio', data: 'abc' }
  assert.equal(findAudio({ steps: [{ type: 'model_output', content: [{ type: 'text', text: 'hi' }, audio] }] }), 'abc')
  assert.equal(findAudio([audio]), 'abc')
})

test('returns null without any', () => {
  for (const answer of [null, {}, 'audio', { type: 'audio' }, { steps: [{ content: [{ type: 'text', data: 'x' }] }] }]) {
    assert.equal(findAudio(answer), null)
  }
})
