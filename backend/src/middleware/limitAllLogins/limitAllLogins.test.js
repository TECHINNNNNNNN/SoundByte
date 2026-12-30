import test from 'node:test'
import assert from 'node:assert/strict'
import express from 'express'
import { limitAllLogins } from './limitAllLogins.js'

test('stops one connection after 100 logins, even right ones, and nobody else', async t => {
  const app = express()
  app.post('/login', limitAllLogins(), (_req, res) => res.sendStatus(200))
  const server = app.listen(0)
  await new Promise(resolve => server.once('listening', resolve))
  t.after(() => server.close())

  const login = async address => {
    const url = `http://127.0.0.1:${server.address().port}/login`
    return (await fetch(url, { method: 'POST', headers: { 'x-real-ip': address } })).status
  }

  for (let i = 0; i < 100; i++) assert.equal(await login('203.0.113.1'), 200)
  assert.equal(await login('203.0.113.1'), 429)
  assert.equal(await login('203.0.113.2'), 200)
})
