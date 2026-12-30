import test from 'node:test'
import assert from 'node:assert/strict'
import { setTimeout as wait } from 'node:timers/promises'
import { createAudioTool } from './createAudioTool.js'

const script = name => `Host: Hi ${name}\nGuest: Hello`

test('two people asking at once each get their own audio', async () => {
  const saved = {}
  const saveAs = (name, ms) => async text => {
    await wait(ms)
    saved[name] = text
  }

  const a = createAudioTool(saveAs('a', 20))
  const b = createAudioTool(saveAs('b', 5))
  await Promise.all([a.execute({ script: script('A') }), b.execute({ script: script('B') })])

  assert.deepEqual(saved, { a: script('A'), b: script('B') })
})

test('makes no audio when the text is not a dialogue, or far too long', async () => {
  let called = false
  const audioTool = createAudioTool(async () => { called = true })

  assert.match(await audioTool.execute({ script: 'Just some text' }), /couldn't be made/)
  assert.match(await audioTool.execute({ script: script('A'.repeat(3000)) }), /too long/)
  assert.equal(called, false)
})

test('says it failed without showing the technical reason', async () => {
  const audioTool = createAudioTool(async () => { throw new Error('S3 bucket secret-name denied') })
  const reply = await audioTool.execute({ script: script('A') })

  assert.match(reply, /couldn't be recorded/)
  assert.doesNotMatch(reply, /S3/)
})
