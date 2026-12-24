import test from 'node:test'
import assert from 'node:assert/strict'
import { audioFormat } from './audioFormat.js'

test('an MP3, with or without a tag in front', () => {
  assert.equal(audioFormat(Buffer.from('ID3\x04\x00rest', 'latin1')), 'mp3')
  assert.equal(audioFormat(Buffer.from([0xff, 0xfb, 0x90, 0x00])), 'mp3')
})

test('a WAV', () => {
  assert.equal(audioFormat(Buffer.from('RIFF\x00\x00\x00\x00WAVEfmt ', 'latin1')), 'wav')
})

test('fails loudly on anything else', () => {
  for (const file of [Buffer.alloc(0), Buffer.from('<html>error</html>'), Buffer.from([0, 0, 0, 0])]) {
    assert.throws(() => audioFormat(file), /isn't an MP3 or a WAV/)
  }
})
