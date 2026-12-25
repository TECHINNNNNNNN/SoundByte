import test from 'node:test'
import assert from 'node:assert/strict'
import { previewText } from './previewText.js'

test('skips the scene, and the name of who speaks', () => {
  assert.equal(previewText('Two experts in a studio.\n\nHOST: Rates fell.\nGUEST: They did.'), 'Rates fell.')
  assert.equal(previewText('**GUEST:** มีคนนอนไม่หลับทั้งคืน\nHOST: ใคร'), 'มีคนนอนไม่หลับทั้งคืน')
})

test('cuts a long line, but never through a Thai letter', () => {
  const short = previewText(`HOST: ${'ที่'.repeat(400)}`)
  assert.equal(short, 'ที่'.repeat(150) + '...')
})

test('is empty when nobody speaks', () => {
  for (const transcript of ['', 'Just a scene.', 'HOST:\nGUEST:']) assert.equal(previewText(transcript), '')
})
