import test from 'node:test'
import assert from 'node:assert/strict'
import express from 'express'
import { limitResetEmails } from './limitResetEmails.js'

test('allows 5 reset emails from one connection, without blocking others', async t => {
  const app = express()
  app.post('/forgot', limitResetEmails(), (_req, res) => res.sendStatus(200))
  const server = app.listen(0)
  await new Promise(resolve => server.once('listening', resolve))
  t.after(() => server.close())

  const ask = async address => {
    const url = `http://127.0.0.1:${server.address().port}/forgot`
    return (await fetch(url, { method: 'POST', headers: { 'x-real-ip': address } })).status
  }

  for (let i = 0; i < 5; i++) assert.equal(await ask('203.0.113.1'), 200)
  assert.equal(await ask('203.0.113.1'), 429)
  assert.equal(await ask('203.0.113.2'), 200)
})
