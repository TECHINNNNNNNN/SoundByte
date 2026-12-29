import test from 'node:test'
import assert from 'node:assert/strict'
import { readLines } from './readLines.ts'

const read = async (...cuts) => {
  const all = []
  for await (const line of readLines(ReadableStream.from(cuts))) all.push(line)
  return all
}

test('puts messages together again, wherever the network cut them', async () => {
  const sent = [{ words: 'ทอง ' }, { words: 'ลง 🙂\n' }, { done: true }]
  const bytes = new TextEncoder().encode(sent.map((one) => `${JSON.stringify(one)}\n`).join(''))

  assert.deepEqual(await read(bytes), sent)
  for (let i = 1; i < bytes.length; i++) assert.deepEqual(await read(bytes.slice(0, i), bytes.slice(i)), sent)
})

test('leaves out a message that broke off halfway', async () => {
  assert.deepEqual(await read(new TextEncoder().encode('{"words":"Go"}\n{"wor')), [{ words: 'Go' }])
})
