import test from 'node:test'
import assert from 'node:assert/strict'

process.env.JWT_SECRET = 'test'
process.env.CLIENT_URL = 'https://site.test'
const { episodeEmail } = await import('./episodeEmail.js')

const digest = { id: 'd1', title: 'Serie A this week' }
const delivery = {
  audioUrl: 'https://audio.test/1.mp3',
  transcript: 'HOST: Which team?\nGUEST: Lazio.',
  hook: 'Lazio โดนแฟนแบนแต่ไม่แพ้มา 128 วัน'
}

const picturesIn = html => [...html.matchAll(/<a href="([^"]*)"[^>]*><img src="([^"]*)" alt="([^"]*)"/g)]
  .map(([, link, src, alt]) => ({ link, src, alt }))

test('says what is new in the subject, and links the bill to the audio', () => {
  const { subject, html } = episodeEmail({ digest, delivery, picture: 'https://audio.test/1.jpg' })
  assert.equal(subject, 'Serie A this week: Lazio โดนแฟนแบนแต่ไม่แพ้มา 128 วัน')
  assert.deepEqual(picturesIn(html)[0], {
    link: 'https://audio.test/1.mp3',
    src: 'https://audio.test/1.jpg',
    alt: 'Listen to Serie A this week. Which team?'
  })
})

test('has a way to the table, and a way to stop the show', () => {
  const [, table, stop] = picturesIn(episodeEmail({ digest, delivery }).html)
  assert.deepEqual([table.alt, table.link], ['Your table', 'https://site.test/dashboard'])
  assert.equal(stop.alt, 'Stop this show')
  assert.match(stop.link, /^https:\/\/site\.test\/unsubscribe#[\w.-]+$/)
})

test('says the same in plain text, with the same links', () => {
  const { html, text } = episodeEmail({ digest, delivery })
  assert.match(text, /^Serie A this week: Lazio .*\n\nWhich team\?\n\nListen: https:\/\/audio\.test\/1\.mp3\n/)
  for (const { link } of picturesIn(html)) assert.ok(text.includes(link), link)
})

test('still works without a hook and a picture of its own', () => {
  const { subject, html } = episodeEmail({ digest, delivery: { ...delivery, hook: null }, picture: null })
  assert.equal(subject, 'Serie A this week: your new episode is here')
  assert.equal(picturesIn(html)[0].src, 'https://site.test/email/new-episode.jpg')
})

test('is exactly the same when it is sent again, or Resend refuses it', () => {
  assert.deepEqual(episodeEmail({ digest, delivery }), episodeEmail({ digest, delivery }))
})
