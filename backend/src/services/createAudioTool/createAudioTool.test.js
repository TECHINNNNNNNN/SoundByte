import test from 'node:test'
import assert from 'node:assert/strict'
import { setTimeout as wait } from 'node:timers/promises'
import { createAudioTool } from './createAudioTool.js'

const script = name => `Host: Hi ${name}\nGuest: Hello`

test('two people asking at once each get their own audio', async () => {
  const saved = {}
  const saveAudio = async (messageId, content) => {
    await wait(messageId === 'message_a' ? 20 : 5)
    saved[messageId] = content
  }

  const a = createAudioTool('message_a', saveAudio)
  const b = createAudioTool('message_b', saveAudio)
  await Promise.all([a.execute({ content: script('A') }), b.execute({ content: script('B') })])

  assert.deepEqual(saved, { message_a: script('A'), message_b: script('B') })
})

test('makes no audio when the text is not a dialogue', async () => {
  let called = false
  const audioTool = createAudioTool('message_a', async () => { called = true })

  assert.match(await audioTool.execute({ content: 'Just some text' }), /couldn't generate the audio/)
  assert.equal(called, false)
})

test('says it failed without showing the technical reason', async () => {
  const audioTool = createAudioTool('message_a', async () => { throw new Error('S3 bucket secret-name denied') })
  const reply = await audioTool.execute({ content: script('A') })

  assert.match(reply, /couldn't generate the audio right now/)
  assert.doesNotMatch(reply, /S3/)
})
