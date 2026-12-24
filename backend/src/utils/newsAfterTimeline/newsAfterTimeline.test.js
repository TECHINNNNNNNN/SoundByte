import test from 'node:test'
import assert from 'node:assert/strict'
import { newsAfterTimeline } from './newsAfterTimeline.js'

test('leaves out the timeline', () => {
  const text = 'TIMELINE\n2026-12-24 12:30 PLANNED\nNEWS\nTwo astronauts will go outside.\n\nMore news.'
  assert.equal(newsAfterTimeline(text), 'Two astronauts will go outside.\n\nMore news.')
})

test('finds the line when it is bold or a heading', () => {
  assert.equal(newsAfterTimeline('**TIMELINE**\nx\n**NEWS**\nHello.'), 'Hello.')
  assert.equal(newsAfterTimeline('## TIMELINE\nx\n## NEWS:\nHello.'), 'Hello.')
})

test('keeps everything when there is no timeline', () => {
  assert.equal(newsAfterTimeline('The BBC NEWS team reported it.'), 'The BBC NEWS team reported it.')
})
