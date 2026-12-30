import test from 'node:test'
import assert from 'node:assert/strict'
import { ticketedCode } from './ticketedCode.js'

test('is the same again for the same code and ticket', () => {
  assert.equal(ticketedCode('code', 'ticket'), ticketedCode('code', 'ticket'))
})

test('is different with another ticket, no ticket or another code', () => {
  const right = ticketedCode('code', 'ticket')
  for (const wrong of [ticketedCode('code', 'other'), ticketedCode('code'), ticketedCode('other', 'ticket')]) {
    assert.notEqual(wrong, right)
  }
})

test("gives away neither the code nor the ticket", () => {
  const stored = ticketedCode('code', 'ticket')
  assert.match(stored, /^[0-9a-f]{64}$/)
})
