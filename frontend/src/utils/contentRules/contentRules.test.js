import test from 'node:test'
import assert from 'node:assert/strict'
import { contentRules } from './contentRules.ts'

const read = (rules) =>
  Object.fromEntries(rules.split('; ').map((rule) => [rule.split(' ')[0], rule.split(' ').slice(1)]))

const rules = read(contentRules('https://api.example.com/api'))
const withGoogle = read(contentRules('https://api.example.com/api', true))

test('only talks to our own site and server', () => {
  assert.deepEqual(rules['connect-src'], ["'self'", 'https://api.example.com/api/'])
})

test('only runs code from our own site', () => {
  assert.deepEqual(rules['script-src'] ?? rules['default-src'], ["'self'"])
})

test('with Google Analytics, just its one script and the place it reports to come on top', () => {
  assert.deepEqual(withGoogle, {
    ...rules,
    'script-src': ["'self'", 'https://www.googletagmanager.com/gtag/js'],
    'connect-src': [...rules['connect-src'], 'https://*.google-analytics.com'],
  })
})
