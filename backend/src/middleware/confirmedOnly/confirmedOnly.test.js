import test from 'node:test'
import assert from 'node:assert/strict'
import { confirmedOnly } from './confirmedOnly.js'

function ask(emailVerified) {
  const said = { next: false }
  const res = { status: code => { said.code = code; return res }, json: body => { said.body = body } }
  confirmedOnly({ user: { emailVerified } }, res, () => { said.next = true })
  return said
}

test('lets people through once their email is confirmed', () => {
  assert.deepEqual(ask(true), { next: true })
})

test('says what to do when it is not', () => {
  const { next, code, body } = ask(false)
  assert.equal(next, false)
  assert.equal(code, 403)
  assert.match(body.error, /confirm your email/)
})
