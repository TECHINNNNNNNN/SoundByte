import test from 'node:test'
import assert from 'node:assert/strict'
import jwt from 'jsonwebtoken'
import { sendResetEmail } from './sendResetEmail.js'
import { resetSecret } from '../../utils/resetSecret/resetSecret.js'

process.env.JWT_SECRET = 'test'
process.env.CLIENT_URL = 'https://site.test'

const user = { id: 'u1', email: 'a@x.co', password: 'hash' }

test('emails the owner a link that lasts an hour', async () => {
  let sent
  await sendResetEmail({ emails: { send: async email => { sent = email; return {} } } }, user)

  assert.deepEqual(sent.to, ['a@x.co'])
  assert.ok(sent.headers['X-Entity-Ref-ID'])
  const token = sent.html.match(/https:\/\/site\.test\/reset-password#([\w.-]+)"/)[1]
  const { userId, iat, exp } = jwt.verify(token, resetSecret(user))
  assert.equal(userId, 'u1')
  assert.equal(exp - iat, 60 * 60)
  assert.ok(sent.text.includes(`https://site.test/reset-password#${token}\n`))
})

test('fails loudly when the email is refused', async () => {
  const resend = { emails: { send: async () => ({ error: { message: 'no such domain' } }) } }
  await assert.rejects(sendResetEmail(resend, user), /no such domain/)
})
