import test from 'node:test'
import assert from 'node:assert/strict'
import { takeTurns } from './takeTurns.ts'

const use = (locks) => Object.defineProperty(globalThis, 'navigator', { value: { locks }, configurable: true })

// Lets one job in at a time, like the browser does
function oneAtATime() {
  let last = Promise.resolve()
  return { request: (_name, job) => (last = last.catch(() => {}).then(job)) }
}

const job = (name, done) => async () => {
  done.push(`${name} starts`)
  await new Promise((resolve) => setTimeout(resolve, 5))
  done.push(`${name} ends`)
  return name
}

test('the second one waits until the first is done', async () => {
  use(oneAtATime())
  const done = []
  const answers = await Promise.all([takeTurns(job('one', done)), takeTurns(job('two', done))])
  assert.deepEqual(done, ['one starts', 'one ends', 'two starts', 'two ends'])
  assert.deepEqual(answers, ['one', 'two'])
})

test('just runs in a browser that has no locks', async () => {
  use(undefined)
  assert.equal(await takeTurns(job('one', [])), 'one')
})

test('passes errors on, and the next one still gets its turn', async () => {
  use(oneAtATime())
  const broken = takeTurns(async () => {
    throw new Error('server is gone')
  })
  const next = takeTurns(job('two', []))
  await assert.rejects(broken, /server is gone/)
  assert.equal(await next, 'two')
})
