import test from 'node:test'
import assert from 'node:assert/strict'
import { waitForPro } from './waitForPro.ts'

// Runs it with a pretend clock. answer(seconds) is what the server says at that moment.
async function run(answer, leaveAfter = Infinity) {
  const page = new AbortController()
  let seconds = 0, asked = 0
  const hasPro = async () => { asked++; return answer(seconds) }
  const pause = async ms => {
    seconds += ms / 1000
    if (seconds >= leaveAfter) page.abort()
  }
  return { on: await waitForPro(hasPro, pause, page.signal), seconds, asked }
}

test('already on: no waiting', async () => {
  assert.deepEqual(await run(() => true), { on: true, seconds: 0, asked: 1 })
})

test('on a few seconds later', async () => {
  assert.deepEqual(await run(s => s >= 5), { on: true, seconds: 6, asked: 4 })
})

test('gives up after 30 seconds', async () => {
  assert.deepEqual(await run(() => false), { on: false, seconds: 30, asked: 16 })
})

test('one failed request is not the end', async () => {
  const result = await run(s => { if (s < 4) throw new Error('no connection'); return true })
  assert.deepEqual(result, { on: true, seconds: 4, asked: 3 })
})

test('stops asking when they leave the page', async () => {
  assert.deepEqual(await run(() => false, 6), { on: false, seconds: 6, asked: 3 })
})
