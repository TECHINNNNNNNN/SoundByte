import test from 'node:test'
import assert from 'node:assert/strict'
import { askForSpeech } from './askForSpeech.js'

const lines = { content: [{ type: 'text', text: 'hi' }], format: { mime_type: 'audio/mp3' }, voices: [{ voice: 'Kore' }] }
const audio = { steps: [{ content: [{ type: 'audio', data: Buffer.from('sound').toString('base64') }] }] }
const limit = wait => [429, { error: { message: `Rate limit exceeded (limit: 10 requests per minute). Please retry in ${wait} or upgrade.` } }]

// Google answers these in turn. Nothing leaves this computer.
function googleSays(t, ...answers) {
  t.mock.method(globalThis, 'fetch', async () => {
    const [status, body] = answers.shift()
    return new Response(JSON.stringify(body), { status })
  })
}
function counter() {
  const waits = []
  return { waits, sleep: async seconds => { waits.push(seconds) } }
}

test('returns the audio Google made', async t => {
  googleSays(t, [200, audio])
  assert.equal((await askForSpeech(lines)).toString(), 'sound')

  const body = JSON.parse(fetch.mock.calls[0].arguments[1].body)
  assert.deepEqual(body.input[0].content, lines.content)
  assert.deepEqual(body.response_format, { type: 'audio', mime_type: 'audio/mp3' })
  assert.deepEqual(body.generation_config.speech_config, [{ voice: 'Kore' }])
})

test('waits as long as Google asks, then goes on', async t => {
  googleSays(t, limit('20s'), limit('5s'), [200, audio])
  const { waits, sleep } = counter()
  assert.equal((await askForSpeech(lines, sleep)).toString(), 'sound')
  assert.deepEqual(waits, [21, 6])
})

test("doesn't wait for hours when the day's limit is reached", async t => {
  googleSays(t, limit('2h28m51s'))
  const { waits, sleep } = counter()
  await assert.rejects(askForSpeech(lines, sleep), /failed \(429\)/)
  assert.deepEqual(waits, [])
})

test('gives up after five tries, and at once on any other problem', async t => {
  googleSays(t, ...Array(5).fill(limit('1s')))
  const { waits, sleep } = counter()
  await assert.rejects(askForSpeech(lines, sleep), /failed \(429\)/)
  assert.equal(waits.length, 4)

  googleSays(t, [500, { error: { message: 'retry in 3s' } }])
  await assert.rejects(askForSpeech(lines, sleep), /failed \(500\)/)
  googleSays(t, [200, { steps: [] }])
  await assert.rejects(askForSpeech(lines, sleep), /no audio/)
})
