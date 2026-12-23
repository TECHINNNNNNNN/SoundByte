import test from 'node:test'
import assert from 'node:assert/strict'
import { tryAgain } from './tryAgain.js'

// Fails this many times, then works
function flaky(failures) {
  const task = async () => {
    task.tries++
    if (task.tries <= failures) throw new Error(`try ${task.tries} failed`)
    return 'done'
  }
  task.tries = 0
  return task
}

test('runs once when it works', async () => {
  const task = flaky(0)
  assert.equal(await tryAgain(task, [1, 1]), 'done')
  assert.equal(task.tries, 1)
})

test('waits, then tries again', async t => {
  t.mock.method(console, 'error', () => {})
  const task = flaky(2)
  const start = Date.now()
  assert.equal(await tryAgain(task, [20, 40]), 'done')
  assert.equal(task.tries, 3)
  assert.ok(Date.now() - start >= 55)
})

test('gives up with the last error', async t => {
  t.mock.method(console, 'error', () => {})
  const task = flaky(9)
  await assert.rejects(tryAgain(task, [1, 1]), /try 3 failed/)
  assert.equal(task.tries, 3)
})
