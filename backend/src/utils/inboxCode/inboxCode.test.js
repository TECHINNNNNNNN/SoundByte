import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { inboxCode } from './inboxCode.js'

process.env.JWT_SECRET = 'test'

test('every spelling of one inbox has the same code', () => {
  assert.equal(inboxCode('Ann.Lee+news@gmail.com'), inboxCode('annlee@gmail.com'))
  assert.notEqual(inboxCode('ann@gmail.com'), inboxCode('bob@gmail.com'))
})

test("doesn't show the email, also not to someone who tries out addresses", () => {
  const code = inboxCode('ann@work.co')
  assert.match(code, /^[0-9a-f]{64}$/)
  assert.notEqual(code, createHash('sha256').update('ann@work.co').digest('hex'))
})

test('needs our secret', () => {
  const code = inboxCode('ann@work.co')
  process.env.JWT_SECRET = 'another'
  assert.notEqual(inboxCode('ann@work.co'), code)
  process.env.JWT_SECRET = 'test'
})
