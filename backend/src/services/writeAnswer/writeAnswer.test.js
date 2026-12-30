import test from 'node:test'
import assert from 'node:assert/strict'
import { createAudioTool } from '../createAudioTool/createAudioTool.js'
import { writeAnswer } from './writeAnswer.js'

const usage = { inputTokens: 1, outputTokens: 1, totalTokens: 2 }
const says = words => [
  { type: 'text-start', id: 't' },
  ...words.map(delta => ({ type: 'text-delta', id: 't', delta })),
  { type: 'text-end', id: 't' }
]
const ends = finishReason => ({ type: 'finish', finishReason, usage })

// A pretend model that plays one list of parts for each step, and remembers what it was asked
function pretend(...steps) {
  const asked = []
  return {
    asked,
    specificationVersion: 'v2',
    provider: 'pretend',
    modelId: 'pretend',
    supportedUrls: {},
    doStream: async options => {
      const parts = steps[asked.length]
      asked.push(options)
      return { stream: ReadableStream.from([{ type: 'stream-start', warnings: [] }, ...parts]) }
    }
  }
}

const now = new Date()
const ON_TABLE = {
  id: 'show-a', title: 'Gold', searchQuery: 'Gold price', mood: 'news', language: 'thai', hosts: 'classic',
  frequency: 'daily', audioLength: 5, timezone: 'Asia/Bangkok', preferredHour: 7, preferredMinute: 0,
  isActive: true, nextGenerationAt: now, updatedAt: now, _count: { deliveries: 3 }
}

const toolsOf = ({ tools }) => tools.map(({ name, id }) => name ?? id)

// With `saveAudio`, they pressed the button for a podcast
function ask(model, saveAudio) {
  const words = []
  const drafts = []
  let podcasts = 0
  const answer = writeAnswer({
    model,
    messages: [{ role: 'user', content: 'What is new?' }],
    shows: [ON_TABLE],
    isPro: true,
    makePodcast: saveAudio && createAudioTool(saveAudio),
    onWords: more => words.push(more),
    onPodcast: () => podcasts++,
    onDraft: fields => drafts.push(fields)
  })
  return { answer, words, drafts, podcasts: () => podcasts }
}

const SHOW = {
  title: 'Serie A', searchQuery: 'Serie A gossip', mood: 'spicy', language: 'thai', hosts: 'classic',
  frequency: 'weekly', weekday: 'monday', time: '07:00', audioLength: 5
}
const writesDown = (json, pieces = [json], toolName = 'draftShow') => [
  { type: 'tool-input-start', id: 'd', toolName },
  ...pieces.map(delta => ({ type: 'tool-input-delta', id: 'd', delta })),
  { type: 'tool-input-end', id: 'd' },
  { type: 'tool-call', toolCallId: 'd', toolName, input: json },
  ends('tool-calls')
]
const changes = change => {
  const nothing = Object.fromEntries([...Object.keys(SHOW), 'isActive'].map(name => [name, null]))
  const json = JSON.stringify({ show: 1, startOver: false, ...nothing, ...change })
  return writesDown(json, json.match(/.{1,7}/g), 'changeShow')
}

test('passes on a show field by field, and stops there, because only a person can order it', async () => {
  const json = JSON.stringify(SHOW)
  const model = pretend(writesDown(json, json.match(/.{1,7}/g)))
  const { answer, drafts, words } = ask(model)

  assert.deepEqual(await answer, { content: 'Serie A', draft: SHOW, searches: 0 })
  assert.deepEqual(drafts[0], { title: 'Serie A' })
  assert.deepEqual(drafts.map(fields => Object.keys(fields).length), [1, 2, 3, 4, 5, 8, 9])
  assert.deepEqual(words, [])
  assert.equal(model.asked.length, 1)
})

test('a change only says what is different, and about which show', async () => {
  const model = pretend(changes({ audioLength: 2, isActive: false }))
  const { answer, drafts } = ask(model)

  const change = { showId: 'show-a', audioLength: 2, isActive: false }
  assert.deepEqual(await answer, { content: 'Gold', draft: change, searches: 0 })
  assert.deepEqual(drafts, [{ showId: 'show-a', audioLength: 2 }, change])
  assert.equal(model.asked.length, 1)
})

test('knows the shows on the table, but not their real ids', async () => {
  const model = pretend([...says(['Hi']), ends('stop')])
  await ask(model).answer
  const read = JSON.stringify(model.asked[0].prompt)
  assert.match(read, /Gold price/)
  assert.doesNotMatch(read, /show-a/)
})

test('when it wrote nothing down, asks again with nothing left but the search', async () => {
  const pointless = [
    changes({}), // Nothing different
    changes({ show: 7, audioLength: 2 }), // No such show
    writesDown(JSON.stringify({ ...SHOW, title: '—', searchQuery: '—' })) // A show about nothing
  ]
  for (const first of pointless) {
    const model = pretend(first, [...says(["I can't do that."]), ends('stop')])
    const { answer, drafts } = ask(model)
    assert.deepEqual(await answer, { content: "I can't do that.", draft: null, searches: 0 })
    assert.deepEqual(drafts, [])

    assert.deepEqual(model.asked.map(toolsOf), [['web_search', 'draftShow', 'changeShow'], ['web_search']])
  }
})

test("can't make a podcast, however nicely they ask, until they press the button", async () => {
  const model = pretend([...says(['Press the button.']), ends('stop')])
  const { answer, podcasts } = ask(model)
  await answer
  assert.ok(!toolsOf(model.asked[0]).includes('makePodcast'))
  assert.equal(podcasts(), 0)
})

test('never passes off a show that makes no sense as a finished one', async () => {
  const model = pretend(
    writesDown(JSON.stringify({ ...SHOW, audioLength: 60 }), []),
    [...says(['That is too long.']), ends('stop')]
  )
  assert.deepEqual(await ask(model).answer, { content: 'That is too long.', draft: null, searches: 0 })
})

test('passes on the words as they come, and gives back the whole answer', async () => {
  const { answer, words } = ask(pretend([...says(['Not ', 'much.']), ends('stop')]))
  assert.deepEqual(await answer, { content: 'Not much.', draft: null, searches: 0 })
  assert.deepEqual(words, ['Not ', 'much.'])
})

test('counts every search, also when it had to ask twice', async () => {
  const search = id => [
    { type: 'tool-call', toolCallId: id, toolName: 'web_search', input: '{}', providerExecuted: true },
    { type: 'tool-result', toolCallId: id, toolName: 'web_search', result: { sources: [] }, providerExecuted: true }
  ]
  const once = pretend([...search('a'), ...search('b'), ...says(['Not much.']), ends('stop')])
  assert.equal((await ask(once).answer).searches, 2)

  const twice = pretend([...search('a'), ...changes({})], [...search('b'), ...says(['Not much.']), ends('stop')])
  assert.equal((await ask(twice).answer).searches, 2)
})

test('after a press, makes one podcast and nothing else, and then says that it is ready', async () => {
  const script = 'Host: Hi\nGuest: Hello'
  const input = JSON.stringify({ script })
  const model = pretend(
    [
      { type: 'tool-input-start', id: 'c', toolName: 'makePodcast' },
      { type: 'tool-input-delta', id: 'c', delta: input },
      { type: 'tool-input-end', id: 'c' },
      { type: 'tool-call', toolCallId: 'c', toolName: 'makePodcast', input },
      ends('tool-calls')
    ],
    [...says(['Here it is.']), ends('stop')]
  )
  const made = []
  const { answer, podcasts } = ask(model, async text => made.push(text))

  assert.equal((await answer).content, 'Here it is.')
  assert.deepEqual(made, [script])
  assert.equal(podcasts(), 1)
  assert.deepEqual(toolsOf(model.asked[0]), ['makePodcast'])
  assert.deepEqual(model.asked.map(({ toolChoice }) => toolChoice.type), ['tool', 'none'])
})

test('never passes off half an answer as a whole one', async () => {
  for (const ending of [[ends('length')], [{ type: 'error', error: new Error('gone') }], []]) {
    await assert.rejects(ask(pretend([...says(['Gold fell because']), ...ending])).answer)
  }
})

test('fails when there is no answer at all', async () => {
  await assert.rejects(ask(pretend([ends('stop')])).answer)
})
