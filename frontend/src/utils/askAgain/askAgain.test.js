import test from 'node:test'
import assert from 'node:assert/strict'
import { askAgain } from './askAgain.ts'

// A server that's back after this many seconds, on a pretend clock
async function run(backAfter, isWorthIt = () => true) {
  let seconds = 0, asked = 0
  const ask = async () => {
    asked++
    if (seconds < backAfter) throw new Error('no answer')
    return 'Ann'
  }
  const pause = async ms => { seconds += ms / 1000 }
  const answer = await askAgain(ask, isWorthIt, pause).catch(error => error.message)
  return { answer, seconds, asked }
}

test('no waiting when the server answers', async () => {
  assert.deepEqual(await run(0), { answer: 'Ann', seconds: 0, asked: 1 })
})

test('gets the answer when the server is back a few seconds later', async () => {
  assert.deepEqual(await run(4), { answer: 'Ann', seconds: 6, asked: 4 })
})

test('gives up after 15 seconds', async () => {
  assert.deepEqual(await run(60), { answer: 'no answer', seconds: 15, asked: 6 })
})

test("doesn't ask again when it's no use", async () => {
  assert.deepEqual(await run(60, () => false), { answer: 'no answer', seconds: 0, asked: 1 })
})
