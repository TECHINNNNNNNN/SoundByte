import test from 'node:test'
import assert from 'node:assert/strict'
import express from 'express'
import { limitEmails } from './limitEmails.js'

// A small server with both kinds of email. /confirm uses the account's address, like the real one.
async function startServer(t) {
  const app = express()
  app.use(express.json())
  const logIn = (req, _res, next) => { req.user = req.body.user; next() }
  const answer = (req, res) => res.sendStatus(req.body.fails ? 400 : 200)
  const limitConfirm = limitEmails()
  app.post('/forgot', limitEmails(), answer)
  app.post('/register', limitConfirm, answer)
  app.post('/confirm', logIn, limitConfirm, answer)

  const server = app.listen(0)
  await new Promise(resolve => server.once('listening', resolve))
  t.after(() => server.close())

  return async (path, body, connection = '203.0.113.1') => (await fetch(`http://127.0.0.1:${server.address().port}${path}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-real-ip': connection },
    body: JSON.stringify(body)
  })).status
}

test('5 emails to one inbox, whatever the connection or spelling', async t => {
  const ask = await startServer(t)
  const spellings = ['ann.lee@gmail.com', 'annlee@gmail.com', 'AnnLee@gmail.com', 'annlee+1@gmail.com', 'a.nnlee@gmail.com']

  for (const [i, email] of spellings.entries()) assert.equal(await ask('/forgot', { email }, `203.0.113.${i}`), 200)
  assert.equal(await ask('/forgot', { email: 'ann.l.ee@gmail.com' }, '203.0.113.99'), 429)
  assert.equal(await ask('/forgot', { email: 'bob@gmail.com' }), 200)
})

test('signing up and asking for a new link share one count, resets have their own', async t => {
  const ask = await startServer(t)
  const user = { email: 'ann@x.co', emailVerified: false }

  assert.equal(await ask('/register', { email: 'ann@x.co' }), 200)
  for (let i = 0; i < 4; i++) assert.equal(await ask('/confirm', { user }), 200)
  assert.equal(await ask('/confirm', { user }), 429)
  assert.equal(await ask('/register', { email: 'ann+again@x.co' }), 429)
  assert.equal(await ask('/forgot', { email: 'ann@x.co' }), 200)
})

test("requests that don't send an email don't count", async t => {
  const ask = await startServer(t)
  const confirmed = { email: 'ann@x.co', emailVerified: true }

  for (let i = 0; i < 8; i++) {
    assert.equal(await ask('/register', { email: 'ann@x.co', fails: true }), 400)
    assert.equal(await ask('/confirm', { user: confirmed }), 200)
    assert.equal(await ask('/forgot', {}), 200)
  }
  assert.equal(await ask('/register', { email: 'ann@x.co' }), 200)
})
