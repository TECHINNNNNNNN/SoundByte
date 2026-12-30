import test from 'node:test'
import assert from 'node:assert/strict'
import { contentRules } from './contentRules.ts'

const rules = Object.fromEntries(
  contentRules('https://api.example.com/api')
    .split('; ')
    .map((rule) => [rule.split(' ')[0], rule.split(' ').slice(1)]),
)

test('only talks to our own site and server', () => {
  assert.deepEqual(rules['connect-src'], ["'self'", 'https://api.example.com/api/'])
})

test('only runs code from our own site', () => {
  assert.deepEqual(rules['script-src'] ?? rules['default-src'], ["'self'"])
})
