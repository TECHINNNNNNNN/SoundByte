import test from 'node:test'
import assert from 'node:assert/strict'
import { speakLines } from './speakLines.js'

test('sends the notes apart from the words, pauses between lines, and returns the sound', async t => {
  const data = Buffer.from(Int16Array.from([0, 16384, -32768]).buffer).toString('base64')
  t.mock.method(globalThis, 'fetch', async () => new Response(JSON.stringify({ steps: [{ content: [{ type: 'audio', data }] }] })))

  const heard = await speakLines('voice_1', [{ text: 'สวัสดี' }, { text: 'เงียบๆ', style: 'slow, quiet and flat' }])
  assert.deepEqual([...heard], [0, 0.5, -1])

  const body = JSON.parse(fetch.mock.calls[0].arguments[1].body)
  assert.deepEqual(body.input[0].content, [
    { type: 'text', text: 'สวัสดี <long pause>' },
    { type: 'text', text: 'เงียบๆ', annotations: [{ type: 'speech_metadata', style: 'slow, quiet and flat' }] }
  ])
  assert.deepEqual(body.generation_config.speech_config, [{ voice: 'voice_1' }])
})
