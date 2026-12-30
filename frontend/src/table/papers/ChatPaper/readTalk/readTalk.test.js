import test from 'node:test'
import assert from 'node:assert/strict'
import { readTalk } from './readTalk.ts'

const user = (id, content) => ({ id, role: 'user', content })
const says = (id, content) => ({ id, role: 'assistant', content })
const writes = (id, draft) => ({ id, role: 'assistant', content: draft.title, metadata: { draft } })
const five = { title: 'Serie A', audioLength: 5 }
const ten = { title: 'Serie A', audioLength: 10 }
const ids = ({ said }) => said.map(({ id }) => id)

test('a normal chat is just what was said, and the answer that is coming', () => {
  const read = readTalk([user('1', 'Hi'), says('2', 'Hello'), user('3', 'News?')], { id: '4', content: 'Gold' })
  assert.deepEqual(ids(read), ['1', '2', '3', '4'])
  assert.equal(read.draft, undefined)
})

test('only the last show counts, and the sentences that made it are left out', () => {
  const read = readTalk([user('1', 'Serie A'), writes('2', five), user('3', '10 minutes'), writes('4', ten)])
  assert.deepEqual(read, { said: [], draft: ten, before: five })
})

test('while it rewrites, the rest of the show stays on the paper', () => {
  const messages = [user('1', 'Serie A'), writes('2', { ...five, mood: 'spicy' }), user('3', 'funny')]
  assert.deepEqual(readTalk(messages, { id: '4', content: '' }).said, [])

  const { draft, before } = readTalk(messages, { id: '4', content: '', draft: { title: 'Serie A', mood: 'friends' } })
  assert.deepEqual(draft, { ...five, mood: 'friends' })
  assert.equal(before.mood, 'spicy')
})

test('a question about something else shows up next to the show', () => {
  const messages = [user('1', 'Serie A'), writes('2', five), user('3', 'Who won?')]
  assert.deepEqual(ids(readTalk(messages, { id: '4', content: 'Milan' })), ['3', '4'])
  assert.deepEqual(ids(readTalk([...messages, says('4', 'Milan')])), ['3', '4'])
  assert.deepEqual(ids(readTalk(messages)), ['3']) // It went wrong, so there is no answer
})

test('another new show is not a correction of the last one', () => {
  const chess = { title: 'Chess', searchQuery: 'Chess news', audioLength: 5 }
  const milan = { title: 'Serie A', searchQuery: 'Milan', audioLength: 5 }
  const messages = [user('1', 'Milan'), writes('2', milan), user('3', 'And one about chess')]
  assert.deepEqual(readTalk([...messages, writes('4', chess)]), { said: [], draft: chess, before: undefined })

  // Its name alone could still be a new name for the same show
  const coming = (draft) => readTalk(messages, { id: '4', content: '', draft })
  assert.deepEqual(coming({ title: 'Chess' }).draft, milan)
  assert.deepEqual(coming({ title: 'Chess', searchQuery: 'Chess news' }).draft, { title: 'Chess', searchQuery: 'Chess news' })
  assert.equal(coming({ title: 'Rossoneri', searchQuery: 'Milan' }).before, milan)
})

test('a change to a show on the table never mixes with a new one', () => {
  const change = { showId: 'a', audioLength: 2 }
  const messages = [user('1', 'Serie A'), writes('2', five), user('3', 'Make world news shorter')]
  assert.deepEqual(readTalk([...messages, writes('4', change)]), { said: [], draft: change, before: undefined })
  assert.deepEqual(readTalk(messages, { id: '4', content: '', draft: { showId: 'a' } }).draft, { showId: 'a' })
})
