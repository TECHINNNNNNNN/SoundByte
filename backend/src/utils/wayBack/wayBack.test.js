import test from 'node:test'
import assert from 'node:assert/strict'
import { wayBack } from './wayBack.js'

test('a login from the app goes back into the app', () => {
  assert.equal(wayBack('number.challenge', 'https://site'), 'app.patongko:/login')
})

test('every other login goes back to the site', () => {
  for (const ticket of ['number', 'number.', '', undefined, ['a.b', 'a.b']]) {
    assert.equal(wayBack(ticket, 'https://site'), 'https://site/auth/callback')
  }
})
