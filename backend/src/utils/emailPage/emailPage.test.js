import test from 'node:test'
import assert from 'node:assert/strict'
import { emailPage } from './emailPage.js'

const page = emailPage({
  title: 'AI <3 jobs',
  background: '#a58e7c',
  pictures: [
    { src: 'https://pictures.test/1.jpg', alt: 'He said "AI <3 jobs"', link: 'https://audio.test/1.mp3?a=1&b=2' },
    { src: 'https://pictures.test/2.jpg', alt: 'Your table', link: 'https://site.test/dashboard' }
  ]
})

test('makes each picture a link of its own, in order, with words for when it is blocked', () => {
  const rows = [...page.matchAll(/<a href="([^"]*)"[^>]*><img src="([^"]*)" alt="([^"]*)"/g)].map(([, ...row]) => row)
  assert.deepEqual(rows, [
    ['https://audio.test/1.mp3?a=1&amp;b=2', 'https://pictures.test/1.jpg', 'He said &quot;AI &lt;3 jobs&quot;'],
    ['https://site.test/dashboard', 'https://pictures.test/2.jpg', 'Your table']
  ])
})

test('shows what people typed as it is, and never runs it', () => {
  assert.match(page, /<title>AI &lt;3 jobs<\/title>/)
})

test('hides nothing, because Google sees that as spam', () => {
  assert.doesNotMatch(page, /display:none|hidden/)
})

test('puts the colour of the photo behind each picture', () => {
  assert.equal(page.match(/bgcolor="#a58e7c"/g).length, 2)
})

test('asks to stay light at night', () => {
  assert.match(page, /name="color-scheme" content="light only"/)
})
