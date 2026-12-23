import test from 'node:test'
import assert from 'node:assert/strict'
import express from 'express'
import { limitSignUps } from './limitSignUps.js'

test('allows 20 new accounts from one connection, and failed tries are free', async t => {
  const app = express()
  app.post('/register', limitSignUps(), (req, res) => res.sendStatus(Number(req.headers.answer)))
  const server = app.listen(0)
  await new Promise(resolve => server.once('listening', resolve))
  t.after(() => server.close())

  const signUp = async (address, answer = '201') => {
    const url = `http://127.0.0.1:${server.address().port}/register`
    return (await fetch(url, { method: 'POST', headers: { 'x-real-ip': address, answer } })).status
  }

  for (let i = 0; i < 5; i++) assert.equal(await signUp('203.0.113.1', '400'), 400)
  for (let i = 0; i < 20; i++) assert.equal(await signUp('203.0.113.1'), 201)
  assert.equal(await signUp('203.0.113.1'), 429)
  assert.equal(await signUp('203.0.113.2'), 201)
})
