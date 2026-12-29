import test from 'node:test'
import assert from 'node:assert/strict'
import { serverMessage } from './serverMessage.ts'

test('passes on what the server said', () => {
  assert.equal(serverMessage({ response: { data: { error: 'This show is paused.' } } }), 'This show is paused.')
  assert.equal(serverMessage({ response: { data: { message: 'Enter your name.' } } }), 'Enter your name.')
})

test('has something to say when the server could not be reached', () => {
  const general = "That didn't work. Please try again."
  assert.equal(serverMessage(new Error('Network Error')), general)
  assert.equal(serverMessage({ response: { data: '' } }), general)
})
