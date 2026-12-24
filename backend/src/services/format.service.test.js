import test from 'node:test'
import assert from 'node:assert/strict'

process.env.GOOGLE_API_KEY = 'test'
const { formatAsDialogue } = await import('./format.service.js')

// Answers in Google's place, so nothing leaves this computer
function googleSays(t, status, body) {
  t.mock.method(globalThis, 'fetch', async () => new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' }
  }))
}

test('returns the script the model wrote', async t => {
  googleSays(t, 200, { candidates: [{ content: { parts: [{ text: 'HOST: Hi\nGUEST: Hello' }] } }] })
  assert.equal(await formatAsDialogue('some research', 'space'), 'HOST: Hi\nGUEST: Hello')
})

test('asks for enough words to fill the episode', async t => {
  googleSays(t, 200, { candidates: [{ content: { parts: [{ text: 'HOST: Hi' }] } }] })
  await formatAsDialogue('some research', 'space', 10)
  assert.match(fetch.mock.calls[0].arguments[1].body, /Write 1750 words in total: about 39 turns/)
})

test('fails when Google does, instead of reading out the research', async t => {
  googleSays(t, 503, { error: { code: 503, message: 'overloaded' } })
  await assert.rejects(formatAsDialogue('some research', 'space'), /Script failed: .*overloaded/)
})

test('fails when the model writes nothing', async t => {
  googleSays(t, 200, { candidates: [{ content: { parts: [{ text: '' }] } }] })
  await assert.rejects(formatAsDialogue('some research', 'space'), /Script failed: the model returned no text/)
})
