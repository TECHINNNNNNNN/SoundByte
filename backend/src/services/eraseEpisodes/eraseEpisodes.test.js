import test from 'node:test'
import assert from 'node:assert/strict'
import { eraseEpisodes } from './eraseEpisodes.js'

const episode = (name, changed) => ({ audioUrl: `https://audio.test/${name}.mp3`, hook: 'A hook', delivered: true, ...changed })

// Writes down what happens, in order. A step named in failing throws instead.
function setUp({ failing } = {}) {
  const done = []
  const step = name => async (...what) => {
    if (name === failing) throw new Error(`${name} failed`)
    done.push([name, ...what])
  }
  return { done, run: episodes => eraseEpisodes({ remove: step('remove'), upload: step('upload') }, episodes) }
}

test('erases every file, then puts the picture where the emails look for it', async () => {
  const { done, run } = setUp()
  await run([episode('one'), episode('two')])

  assert.deepEqual(done[0], ['remove', ['https://audio.test/one.mp3', 'https://audio.test/two.mp3']])
  assert.deepEqual(done.slice(1).map(([name, , audioUrl]) => [name, audioUrl]), [
    ['upload', 'https://audio.test/one.mp3'],
    ['upload', 'https://audio.test/two.mp3']
  ])
  assert.deepEqual([...done[1][1].subarray(0, 3)], [0xff, 0xd8, 0xff]) // How every JPG starts
})

test('leaves nothing behind when no email shows the picture', async () => {
  const { done, run } = setUp()
  await run([episode('not-emailed', { delivered: false }), episode('standard-photo', { hook: null })])
  assert.deepEqual(done.map(([name]) => name), ['remove'])
})

test('does all of them, also when there are many', async () => {
  const { done, run } = setUp()
  await run(Array.from({ length: 45 }, (_, i) => episode(i)))
  assert.equal(new Set(done.slice(1).map(([, , audioUrl]) => audioUrl)).size, 45)
})

test('fails when the files are still there', async () => {
  const { done, run } = setUp({ failing: 'remove' })
  await assert.rejects(run([episode('one')]), /remove failed/)
  assert.deepEqual(done, [])
})

test("doesn't fail over the picture, because the episode is gone", async t => {
  t.mock.method(console, 'error', () => {})
  await setUp({ failing: 'upload' }).run([episode('one')])
  assert.equal(console.error.mock.callCount(), 1)
})
