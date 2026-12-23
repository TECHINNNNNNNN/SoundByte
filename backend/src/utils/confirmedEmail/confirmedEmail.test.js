import test from 'node:test'
import assert from 'node:assert/strict'
import { confirmedEmail } from './confirmedEmail.js'

test('takes the email Google confirmed', () => {
  assert.equal(confirmedEmail({ emails: [{ value: 'a@x.co', verified: true }] }), 'a@x.co')
})

test('takes the primary email on GitHub', () => {
  const emails = [
    { value: 'old@x.co', primary: false, verified: true },
    { value: 'a@x.co', primary: true, verified: true }
  ]
  assert.equal(confirmedEmail({ emails }), 'a@x.co')
})

test('ignores an email nobody confirmed', () => {
  assert.equal(confirmedEmail({ emails: [{ value: 'victim@x.co', primary: true, verified: false }] }), null)
  assert.equal(confirmedEmail({ emails: [{ value: 'victim@x.co' }] }), null)
  assert.equal(confirmedEmail({}), null)
})
