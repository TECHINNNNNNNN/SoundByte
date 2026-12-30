import test from 'node:test'
import assert from 'node:assert/strict'
import { pictureUrl } from './pictureUrl.js'

test('is the link of the audio, but for a JPG', () => {
  assert.equal(pictureUrl('https://a.s3.b.amazonaws.com/audio/digest-1.mp3'), 'https://a.s3.b.amazonaws.com/audio/digest-1.jpg')
  assert.equal(pictureUrl('https://a.s3.b.amazonaws.com/audio/digest-2.wav'), 'https://a.s3.b.amazonaws.com/audio/digest-2.jpg')
})
