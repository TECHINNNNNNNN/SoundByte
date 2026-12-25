import test from 'node:test'
import assert from 'node:assert/strict'
import { storySearch } from './storySearch.js'

const show = { topic: 'space', period: 'week', minutes: 5, now: new Date('2026-12-25T06:00:00Z') }

test('asks for one story in depth, from the right period', () => {
  const text = storySearch(show)
  assert.match(text, /Topic: space/)
  assert.match(text, /25 December 2026/)
  assert.match(text, /news of the past week/)
  assert.match(text, /450 to 600 words of plain facts about that one story/)
  assert.match(text, /Start each story with a line "STORY: "/)
})

test('asks for less in a short episode, and two stories in a long one', () => {
  assert.match(storySearch({ ...show, minutes: 2 }), /250 to 350 words/)
  assert.match(storySearch({ ...show, minutes: 10 }), /each of the two stories/)
})

test('names the stories people already heard', () => {
  assert.match(storySearch({ ...show, told: ['An elephant ate the salt', 'A bank paid in soap'] }), /choose something else:\n- An elephant ate the salt\n- A bank paid in soap\n/)
  assert.doesNotMatch(storySearch(show), /already heard/)
})
