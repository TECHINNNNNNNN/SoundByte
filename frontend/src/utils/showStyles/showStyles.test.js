import test from 'node:test'
import assert from 'node:assert/strict'
import { LANGUAGES, MOODS, HOSTS, styleName } from './showStyles.ts'
import * as server from '../../../../backend/src/services/showStyles/showStyles.js'

test('offers exactly what the server accepts', () => {
  assert.deepEqual(Object.keys(LANGUAGES), server.LANGUAGES)
  assert.deepEqual(Object.keys(MOODS), server.MOODS)
  assert.deepEqual(Object.keys(HOSTS), Object.keys(server.HOSTS))
})

test('names the style of a show', () => {
  assert.equal(styleName({ mood: 'spicy', language: 'thai' }), 'Spicy, Thai')
  assert.equal(styleName({}), '')
})
