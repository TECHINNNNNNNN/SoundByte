import test from 'node:test'
import assert from 'node:assert/strict'
import { showStyleProblem } from './showStyleProblem.js'
import { LANGUAGES, MOODS } from '../showStyles/showStyles.js'

const style = { language: 'thai', mood: 'spicy', hosts: 'street' }

test('allows every language and mood with the classic hosts', () => {
  for (const language of LANGUAGES) {
    for (const mood of MOODS) assert.equal(showStyleProblem({ language, mood, hosts: 'classic' }), null)
  }
})

test('keeps the Thai hosts out of an English show', () => {
  assert.equal(showStyleProblem(style), null)
  assert.match(showStyleProblem({ ...style, language: 'english' }), /don't speak English/)
})

test('refuses made-up values', () => {
  for (const wrong of ['klingon', '', null, 5, ['thai'], 'constructor', undefined]) {
    assert.match(showStyleProblem({ ...style, language: wrong }), /^Language must be/)
    assert.match(showStyleProblem({ ...style, mood: wrong }), /^Mood must be/)
    assert.match(showStyleProblem({ ...style, hosts: wrong }), /^Hosts must be/)
  }
})
