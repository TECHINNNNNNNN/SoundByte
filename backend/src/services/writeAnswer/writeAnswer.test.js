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

function ask(model, saveAudio = async () => {}) {
  const words = []
  let podcasts = 0
  const answer = writeAnswer({
    model,
    messages: [{ role: 'user', content: 'What is new?' }],
    makePodcast: createAudioTool(saveAudio),
    onWords: more => words.push(more),
    onPodcast: () => podcasts++
  })
  return { answer, words, podcasts: () => podcasts }
}

test('passes on the words as they come, and gives back the whole answer', async () => {
  const { answer, words } = ask(pretend([...says(['Not ', 'much.']), ends('stop')]))
  assert.equal(await answer, 'Not much.')
  assert.deepEqual(words, ['Not ', 'much.'])
})

test('makes one podcast, and then only says that it is ready', async () => {
  const script = 'Host: Hi\nGuest: Hello'
  const input = JSON.stringify({ script })
  const model = pretend(
    [
      ...says(['Making it now.']),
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

  assert.equal(await answer, 'Making it now.\n\nHere it is.')
  assert.deepEqual(made, [script])
  assert.equal(podcasts(), 1)
  assert.deepEqual(model.asked[1].toolChoice, { type: 'none' })
})

test('never passes off half an answer as a whole one', async () => {
  for (const ending of [[ends('length')], [{ type: 'error', error: new Error('gone') }], []]) {
    await assert.rejects(ask(pretend([...says(['Gold fell because']), ...ending])).answer)
  }
})

test('fails when there is no answer at all', async () => {
  await assert.rejects(ask(pretend([ends('stop')])).answer)
})
