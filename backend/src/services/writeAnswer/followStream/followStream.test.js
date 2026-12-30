import test from 'node:test'
import assert from 'node:assert/strict'
import { checkLinks } from '../checkLinks/checkLinks.js'
import { followStream } from './followStream.js'

const words = (...all) => all.map(text => ({ type: 'text-delta', text }))
const pen = (input, pieces, more) => [
  { type: 'tool-input-start', id: 'd', toolName: 'pen' },
  ...pieces.map(delta => ({ type: 'tool-input-delta', id: 'd', delta })),
  { type: 'tool-call', toolName: 'pen', input, ...more }
]
const ends = finishReason => ({ type: 'finish', finishReason })

async function follow(parts, read = (_, fields) => fields) {
  const heard = { words: [], drafts: [], podcasts: 0 }
  const answer = await followStream(parts, {
    pens: ['pen'],
    read,
    links: checkLinks(),
    onWords: more => heard.words.push(more),
    onPodcast: () => heard.podcasts++,
    onDraft: draft => heard.drafts.push(draft)
  })
  return { ...answer, ...heard }
}

test('passes on words as they come, with space between two steps', async () => {
  const step = { type: 'start-step' }
  const { answer, words: heard } = await follow([step, ...words('Making ', 'it.'), step, ...words('Ready.'), ends('stop')])
  assert.equal(answer, 'Making it.\n\nReady.')
  assert.deepEqual(heard, ['Making ', 'it.', '\n\nReady.'])
})

test('only links to pages that the search found', async () => {
  const search = { type: 'tool-result', toolName: 'web_search', output: { sources: [{ type: 'url', url: 'https://a.example' }, { type: 'api', name: 'oai-weather' }] } }
  const { answer } = await follow([search, ...words('[A](https://a.example) ', '[B](https://b.example)'), ends('stop')])
  assert.equal(answer, '[A](https://a.example) B')
})

test('passes on a draft each time there is more of it', async () => {
  const { draft, drafts } = await follow([
    ...pen({ a: 1, b: 2 }, ['{"a":', '1', ',"b"', ':2}']), ends('tool-calls')
  ])
  assert.deepEqual(draft, { a: 1, b: 2 })
  assert.deepEqual(drafts, [{ a: 1 }, { a: 1, b: 2 }])
})

test('has no draft after a search, because a web page could have ordered it', async () => {
  const search = { type: 'tool-result', toolName: 'web_search', output: {} }
  const { draft, drafts } = await follow([search, ...pen({ a: 1, b: 2 }, ['{"a":1,"b"', ':2}']), ends('tool-calls')])
  assert.deepEqual([draft, drafts], [null, []])
})

test('has no draft when the pen wrote nothing', async () => {
  const { answer, draft, drafts } = await follow([...pen({ a: 1 }, ['{"a":1}']), ends('tool-calls')], () => null)
  assert.deepEqual([answer, draft, drafts], ['', null, []])
})

test('has no draft when the pen wrote something that is not allowed, only the words after it', async () => {
  const { answer, draft } = await follow([...pen({ a: 1 }, [], { invalid: true }), ...words('Sorry.'), ends('stop')])
  assert.deepEqual([answer, draft], ['Sorry.', null])
})

test('throws when it broke off', async () => {
  await assert.rejects(follow([...words('Gold fell because'), ends('length')]))
  await assert.rejects(follow([...pen({ a: 1 }, ['{"a":1']), ends('length')]))
  await assert.rejects(follow([{ type: 'error', error: new Error('gone') }]), /gone/)
  await assert.rejects(follow([ends('stop')]))
})
