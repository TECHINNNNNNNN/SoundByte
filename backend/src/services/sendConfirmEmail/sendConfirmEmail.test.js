import test from 'node:test'
import assert from 'node:assert/strict'
import jwt from 'jsonwebtoken'
import { sendConfirmEmail } from './sendConfirmEmail.js'
import { confirmSecret } from '../../utils/confirmSecret/confirmSecret.js'

process.env.JWT_SECRET = 'test'
process.env.CLIENT_URL = 'https://site.test'

const user = { id: 'u1', email: 'a@x.co', name: 'Buy cheap pills' }

test('emails a link that lasts a day, without the name they typed', async () => {
  let sent
  await sendConfirmEmail({ emails: { send: async email => { sent = email; return {} } } }, user)

  assert.deepEqual(sent.to, ['a@x.co'])
  assert.ok(sent.headers['X-Entity-Ref-ID'])
  assert.doesNotMatch(sent.html + sent.text + sent.subject, /pills/)
  const token = sent.html.match(/https:\/\/site\.test\/confirm-email#([\w.-]+)"/)[1]
  const { userId, iat, exp } = jwt.verify(token, confirmSecret(user))
  assert.equal(userId, 'u1')
  assert.equal(exp - iat, 24 * 60 * 60)
  assert.ok(sent.text.includes(`https://site.test/confirm-email#${token}\n`))
})

test('fails loudly when the email is refused', async () => {
  const resend = { emails: { send: async () => ({ error: { message: 'no such domain' } }) } }
  await assert.rejects(sendConfirmEmail(resend, user), /no such domain/)
})
