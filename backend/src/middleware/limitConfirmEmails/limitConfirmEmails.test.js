import test from 'node:test'
import assert from 'node:assert/strict'
import express from 'express'
import { limitConfirmEmails } from './limitConfirmEmails.js'

test('allows each person 5 links, whatever connection they use', async t => {
  const app = express()
  const logIn = (req, _res, next) => { req.user = { id: req.headers.person }; next() }
  app.post('/send', logIn, limitConfirmEmails(), (_req, res) => res.sendStatus(200))
  const server = app.listen(0)
  await new Promise(resolve => server.once('listening', resolve))
  t.after(() => server.close())

  const ask = async (person, address) => {
    const url = `http://127.0.0.1:${server.address().port}/send`
    return (await fetch(url, { method: 'POST', headers: { person, 'x-real-ip': address } })).status
  }

  for (let i = 0; i < 5; i++) assert.equal(await ask('ann', `203.0.113.${i}`), 200)
  assert.equal(await ask('ann', '203.0.113.9'), 429)
  assert.equal(await ask('bob', '203.0.113.9'), 200)
})
