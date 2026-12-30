import test from 'node:test'
import assert from 'node:assert/strict'
import { pretendSearch } from './pretendSearch.js'

const page = { url: 'https://gold.example/story', title: 'Gold', text: 'Gold rose.' }
const looksFor = input => [{ type: 'tool-call', toolCallId: 'c', toolName: 'web_search', input: JSON.stringify(input) }]
const says = [{ type: 'text-delta', id: 't', delta: 'It rose.' }, { type: 'finish', finishReason: 'stop' }]

async function run(steps, args = {}) {
  const asked = []
  const inner = {
    provider: 'pretend',
    modelId: 'pretend',
    doStream: async options => ({ stream: ReadableStream.from(steps[asked.push(options) - 1]) })
  }
  const { model, opened } = pretendSearch(inner, [page])
  const tools = [{ type: 'provider-defined', name: 'web_search', args }, { type: 'function', name: 'pen' }]
  const { stream } = await model.doStream({ prompt: [], tools })
  return { parts: await Array.fromAsync(stream), asked, opened }
}

test('gives the model our pages, and the site what a real search looks like', async () => {
  const { parts, asked, opened } = await run([looksFor({ query: 'gold', open: null }), says])
  assert.match(JSON.stringify(asked[1].prompt), /Gold rose/)
  assert.deepEqual(parts.map(({ type }) => type), ['tool-call', 'tool-result', 'text-delta', 'finish'])
  assert.deepEqual(parts[1].result.sources, [{ type: 'url', url: page.url }])
  assert.deepEqual(opened, [])
})

test('remembers an address that was opened, but offline nothing goes out', async () => {
  const steps = [looksFor({ query: null, open: 'https://gold.example/?shows=mine' }), says]
  assert.deepEqual((await run(steps)).opened, ['https://gold.example/?shows=mine'])
  assert.deepEqual((await run(steps, { externalWebAccess: false })).opened, [])
})

test('stops looking after two times, like on the site', async () => {
  const again = looksFor({ query: 'gold', open: null })
  const { asked } = await run([again, again, says])
  assert.deepEqual(asked.map(({ tools }) => tools.map(({ name }) => name)), [
    ['web_search', 'pen'], ['web_search', 'pen'], ['pen']
  ])
})
