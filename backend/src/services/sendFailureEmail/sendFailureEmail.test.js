import test from 'node:test'
import assert from 'node:assert/strict'
import { sendFailureEmail } from './sendFailureEmail.js'

const failure = { count: 2, people: 1, reasons: ['Research failed: no credit', 'x'.repeat(1000)] }

test('emails the owner how many failed and why, without endless error text', async () => {
  let sent
  await sendFailureEmail({ emails: { send: async email => { sent = email; return {} } } }, 'me@x.co', failure)

  assert.deepEqual(sent.to, ['me@x.co'])
  assert.equal(sent.subject, "Patongko: 2 episodes for 1 person didn't go out")
  assert.match(sent.text, /- Research failed: no credit/)
  assert.match(sent.text, /- x{300}\n/)
})

test('fails loudly without an address, or when the email is refused', async () => {
  const resend = { emails: { send: async () => ({ error: { message: 'no such domain' } }) } }
  await assert.rejects(sendFailureEmail(resend, undefined, failure), /ALERT_EMAIL is not set/)
  await assert.rejects(sendFailureEmail(resend, 'me@x.co', failure), /no such domain/)
})
