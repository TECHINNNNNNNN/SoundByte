import test from 'node:test'
import assert from 'node:assert/strict'

process.env.GOOGLE_API_KEY = 'test'
const { formatAsDialogue, hookFor } = await import('./format.service.js')

// Answers in Google's place, so nothing leaves this computer
function googleSays(t, status, body) {
  t.mock.method(globalThis, 'fetch', async () => new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' }
  }))
}

// Answers each request in turn, and remembers what was asked
function googleAnswers(t, ...texts) {
  const asked = []
  t.mock.method(globalThis, 'fetch', async (url, { body }) => {
    asked.push({ url: String(url), body })
    return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: texts[asked.length - 1] }] } }] }), {
      headers: { 'content-type': 'application/json' }
    })
  })
  return asked
}

test('returns the script the model wrote when the check finds nothing', async t => {
  googleAnswers(t, 'HOST: Hi\nGUEST: Hello', '[]')
  assert.equal(await formatAsDialogue('some research', 'space'), 'HOST: Hi\nGUEST: Hello')
})

test('asks for enough words to fill the episode', async t => {
  const asked = googleAnswers(t, 'HOST: Hi', '[]')
  await formatAsDialogue('some research', 'space', 10)
  assert.match(asked[0].body, /Write 1750 words in total: about 39 turns/)
})

test('gives a story to the better writer, then checks its facts', async t => {
  for (const [mood, words] of [['friends', /sharper tongue/], ['spicy', /it's her show/]]) {
    const fix = [{ n: 2, news: 'some of them', extra: ['All'], instead: 'Some of them' }]
    const asked = googleAnswers(t, 'HOST: Who?\nGUEST: All of them', JSON.stringify(fix))

    assert.equal(await formatAsDialogue('some research', 'space', 5, { language: 'thai', mood }), 'HOST: Who?\nGUEST: Some of them')
    assert.equal(asked.length, 2)
    assert.match(asked[0].body, words)
    assert.match(asked[1].body, /some research/)
    for (const { url, body } of asked) {
      assert.match(url, /3\.8-flash/)
      assert.equal(JSON.parse(body).generationConfig.maxOutputTokens, 16000)
    }
  }
})

test('lets the cheaper model write the news, and the better one check it', async t => {
  const fix = [{ n: 1, news: 'began replacing it', extra: ['fixed'], instead: 'They began to fix it' }]
  const asked = googleAnswers(t, 'HOST: They fixed it', JSON.stringify(fix))

  assert.equal(await formatAsDialogue('some research', 'space', 5, { language: 'thai' }), 'HOST: They began to fix it')
  assert.equal(asked.length, 2)
  assert.match(asked[0].url, /3\.1-flash-lite/)
  assert.match(asked[1].url, /3\.8-flash/)
  assert.match(asked[1].body, /some research/)
})

test("fails when the news couldn't be checked", async t => {
  googleAnswers(t, 'HOST: Hi', 'Looks fine to me!')
  await assert.rejects(formatAsDialogue('some research', 'space'), /Script failed/)
})

test("fails when the script is cut off, so half an episode doesn't go out", async t => {
  googleSays(t, 200, { candidates: [{ content: { parts: [{ text: 'HOST: Hi' }] }, finishReason: 'MAX_TOKENS' }] })
  await assert.rejects(formatAsDialogue('some research', 'space', 5, { mood: 'spicy' }), /cut off halfway/)
})

test("fails when the script is far too long, before anyone records it", async t => {
  const asked = googleAnswers(t, `HOST: ${'blah '.repeat(1300)}`)
  await assert.rejects(formatAsDialogue('some research', 'space', 2), /far too long/)
  assert.equal(asked.length, 1)
})

test('fails when Google does, instead of reading out the research', async t => {
  googleSays(t, 503, { error: { code: 503, message: 'overloaded' } })
  await assert.rejects(formatAsDialogue('some research', 'space'), /Script failed: .*overloaded/)
})

test('fails when the model writes nothing', async t => {
  googleSays(t, 200, { candidates: [{ content: { parts: [{ text: '' }] } }] })
  await assert.rejects(formatAsDialogue('some research', 'space'), /Script failed: the model returned no text/)
})

test('lets the better model write the hook from the finished script', async t => {
  const asked = googleAnswers(t, 'A moon that hums')
  assert.equal(await hookFor('HOST: The moon hums', 'english'), 'A moon that hums')
  assert.match(asked[0].url, /3\.8-flash/)
  assert.match(asked[0].body, /The moon hums/)
})

test("doesn't stop the episode when Google can't write a hook", async t => {
  t.mock.method(console, 'error', () => {})
  googleSays(t, 503, { error: { code: 503, message: 'overloaded' } })
  assert.equal(await hookFor('HOST: The moon hums', 'english'), null)
})
