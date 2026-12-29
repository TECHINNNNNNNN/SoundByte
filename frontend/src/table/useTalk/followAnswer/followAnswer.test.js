import test from 'node:test'
import assert from 'node:assert/strict'
import { followAnswer, NoAnswer } from './followAnswer.ts'

async function* pieces(...all) {
  for (const piece of all) {
    if (piece instanceof Error) throw piece
    yield piece
  }
}
const nothingSaved = async () => undefined

test('shows the words as they come, and gives back the whole answer', async () => {
  const seen = []
  const answer = await followAnswer(
    pieces({ id: 'a' }, { words: 'Not ' }, { words: 'much.' }, { done: true, audioUrl: null }),
    nothingSaved,
    ({ content }) => seen.push(content),
  )
  assert.deepEqual(answer, { id: 'a', content: 'Not much.', audioUrl: undefined })
  assert.deepEqual(seen, ['', '', 'Not ', 'Not much.'])
})

test('says when a podcast is being made, and stops saying it when there are words again', async () => {
  const seen = []
  await followAnswer(
    pieces({ id: 'a' }, { isMakingPodcast: true }, { words: 'Here it is.' }, { done: true, audioUrl: 'x.mp3' }),
    nothingSaved,
    ({ isMakingPodcast }) => seen.push(isMakingPodcast),
  )
  assert.deepEqual(seen, [false, false, true, false])
})

test('gets the saved answer when the connection drops', async () => {
  const saved = { id: 'a', content: 'All of it.' }
  for (const drop of [[], [new TypeError('network error')]]) {
    let tries = 0
    let last
    const findSaved = async (id) => {
      assert.equal(id, 'a')
      if (++tries === 1) throw new Error('still offline')
      return tries === 3 ? saved : undefined
    }
    const answer = await followAnswer(
      pieces({ id: 'a' }, { words: 'All ' }, ...drop),
      findSaved,
      (coming) => (last = coming),
      1,
    )
    assert.equal(answer, saved)
    assert.equal(last.isCutOff, true)
    assert.equal(last.content, 'All ')
  }
})

test('gives up when it never gets saved', async () => {
  await assert.rejects(followAnswer(pieces({ id: 'a' }), nothingSaved, () => {}, 0), NoAnswer)
})

test("doesn't wait when the server says it failed, or never started", async () => {
  const neverLook = () => assert.fail('looked for an answer that will never come')
  await assert.rejects(followAnswer(pieces({ id: 'a' }, { error: 'No.' }), neverLook, () => {}), /No\./)
  await assert.rejects(followAnswer(pieces(new Error('403')), neverLook, () => {}), /403/)
})
