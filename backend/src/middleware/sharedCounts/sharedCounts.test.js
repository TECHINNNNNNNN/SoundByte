import test from 'node:test'
import assert from 'node:assert/strict'
import express from 'express'
import { rateLimit } from 'express-rate-limit'
import { sharedCounts } from './sharedCounts.js'

// Just enough of Redis for the limiter: it stores a script first, and then counts with it
function countingRedis() {
  const counts = new Map()
  return async (command, ...args) => {
    if (command === 'SCRIPT') return 'script'
    const key = args[2]
    counts.set(key, (counts.get(key) ?? 0) + 1)
    return [counts.get(key), 60_000]
  }
}

async function startServer(t, redis, name) {
  const app = express()
  app.use(rateLimit({ ...sharedCounts(redis, name), windowMs: 60_000, limit: 3 }))
  app.get('/', (_req, res) => res.sendStatus(200))
  const server = app.listen(0, '127.0.0.1')
  await new Promise(resolve => server.once('listening', resolve))
  t.after(() => server.close())
  return async () => (await fetch(`http://127.0.0.1:${server.address().port}`)).status
}

test('two servers count together', async t => {
  const redis = countingRedis()
  const [one, two] = [await startServer(t, redis, 'logins'), await startServer(t, redis, 'logins')]
  assert.deepEqual([await one(), await two(), await one()], [200, 200, 200])
  assert.deepEqual([await one(), await two()], [429, 429])
})

test('two limits with different names stay apart', async t => {
  const redis = countingRedis()
  const [logins, emails] = [await startServer(t, redis, 'logins'), await startServer(t, redis, 'emails')]
  for (let i = 0; i < 4; i++) await logins()
  assert.equal(await logins(), 429)
  assert.equal(await emails(), 200)
})

test('lets everyone in when Redis is gone, without a word in the log for each of them', async t => {
  const log = t.mock.method(console, 'error', () => {})
  const ask = await startServer(t, async () => { throw new Error('gone') }, 'logins')
  for (let i = 0; i < 5; i++) assert.equal(await ask(), 200)
  assert.equal(log.mock.callCount(), 0)
})
