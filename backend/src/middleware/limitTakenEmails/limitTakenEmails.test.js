import test from 'node:test'
import assert from 'node:assert/strict'
import express from 'express'
import { limitTakenEmails } from './limitTakenEmails.js'

// A tiny sign-up page that gives whatever answer we ask for
async function startSignUp(t) {
  const app = express()
  app.post('/register', limitTakenEmails(), (req, res) => res.sendStatus(Number(req.headers.answer)))
  const server = app.listen(0)
  await new Promise(resolve => server.once('listening', resolve))
  t.after(() => server.close())

  return async (answer, address = '203.0.113.1') => {
    const url = `http://127.0.0.1:${server.address().port}/register`
    return (await fetch(url, { method: 'POST', headers: { 'x-real-ip': address, answer } })).status
  }
}

test('after 20 taken emails, taken and free ones get the same answer', async t => {
  const signUp = await startSignUp(t)
  for (let i = 0; i < 20; i++) assert.equal(await signUp('409'), 409)
  assert.equal(await signUp('409'), 429)
  assert.equal(await signUp('201'), 429)
})

test('does not block other people', async t => {
  const signUp = await startSignUp(t)
  for (let i = 0; i < 21; i++) await signUp('409')
  assert.equal(await signUp('201', '203.0.113.2'), 201)
})

test('20 people on one connection can sign up at the same moment', async t => {
  const signUp = await startSignUp(t)
  const answers = await Promise.all(Array.from({ length: 20 }, () => signUp('201')))
  assert.ok(answers.every(answer => answer === 201))
})

test('new accounts and typos never count', async t => {
  const signUp = await startSignUp(t)
  for (let i = 0; i < 25; i++) {
    assert.equal(await signUp('201'), 201)
    assert.equal(await signUp('400'), 400)
  }
  assert.equal(await signUp('409'), 409)
})
