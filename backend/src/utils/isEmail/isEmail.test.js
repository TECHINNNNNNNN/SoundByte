import test from 'node:test'
import assert from 'node:assert/strict'
import { isEmail } from './isEmail.js'

test('real addresses are fine', () => {
  const real = ['ann@example.com', 'ann.lee+news@mail.example.co.th', "o'neil_1@example.io", 'สมชาย@example.com']
  for (const email of real) assert.equal(isEmail(email), true, email)
})

test('anything that hides who it goes to is not', () => {
  const hiding = [
    'Ann <bob@example.com>', 'a@x.com,b@x.com', 'a@x.com b@x.com', 'a@x.com\nBcc: b@x.com', '"a"@x.com', 'a@@x.com'
  ]
  for (const email of hiding) assert.equal(isEmail(email), false, email)
})

test('and neither is something else, or something endless', () => {
  for (const other of ['a@x', 'a@x.com.', 'ann', '', null, ['a@x.com']]) assert.equal(isEmail(other), false)
  assert.equal(isEmail(`${'a'.repeat(250)}@x.com`), false)
})
