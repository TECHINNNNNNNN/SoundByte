import test from 'node:test'
import assert from 'node:assert/strict'
import express from 'express'
import { limitLogins } from './limitLogins.js'

// A tiny login page where the only right password is "right"
async function startLogin(t) {
  const app = express()
  app.post('/login', limitLogins(), express.json(), (req, res) => {
    res.sendStatus(req.body.password === 'right' ? 200 : 401)
  })
  const server = app.listen(0)
  await new Promise(resolve => server.once('listening', resolve))
  t.after(() => server.close())

  return async (password, address = '203.0.113.1') => {
    const res = await fetch(`http://127.0.0.1:${server.address().port}/login`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-real-ip': address },
      body: JSON.stringify({ password })
    })
    return res.status
  }
}

test('blocks everything after 10 wrong passwords, even the right one', async t => {
  const login = await startLogin(t)
  for (let i = 0; i < 10; i++) assert.equal(await login('wrong'), 401)
  assert.equal(await login('wrong'), 429)
  assert.equal(await login('right'), 429)
})

test('does not block other people', async t => {
  const login = await startLogin(t)
  for (let i = 0; i < 11; i++) await login('wrong')
  assert.equal(await login('right', '203.0.113.2'), 200)
})

test('never counts logins that work', async t => {
  const login = await startLogin(t)
  for (let i = 0; i < 15; i++) assert.equal(await login('right'), 200)
})
