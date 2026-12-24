import test from 'node:test'
import assert from 'node:assert/strict'
import { escapeHtml } from './escapeHtml.js'

test('text with special characters', () => {
  assert.equal(escapeHtml('AI <3 "jobs" & Q\'s'), 'AI &lt;3 &quot;jobs&quot; &amp; Q&#39;s')
})

test('a link or script stays plain text', () => {
  assert.equal(escapeHtml('<script>'), '&lt;script&gt;')
})

test('normal text, also Thai and emoji, stays the same', () => {
  assert.equal(escapeHtml('ข่าวไทย 🎧 today'), 'ข่าวไทย 🎧 today')
})
