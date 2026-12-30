import test from 'node:test'
import assert from 'node:assert/strict'
import { writeHook } from './writeHook.js'

const script = 'HOST: Who?\nGUEST: Lazio.'

test('asks for one line in the language of the show', async () => {
  let asked
  const hook = await writeHook(script, 'thai', async (...question) => {
    asked = question
    return 'Lazio โดนแฟนแบนแต่ไม่แพ้มา 128 วัน'
  })
  assert.equal(hook, 'Lazio โดนแฟนแบนแต่ไม่แพ้มา 128 วัน')
  assert.match(asked[0], /natural spoken Thai/)
  assert.equal(asked[1], script)
})

test('takes off what the model puts around it', async () => {
  assert.equal(await writeHook(script, 'english', async () => ' "The team nobody\n came to see" \n'), 'The team nobody came to see')
  assert.equal(await writeHook(script, 'english', async () => '**A panda with no black**'), 'A panda with no black')
})

test('does without one when it fails, is empty or far too long', async t => {
  t.mock.method(console, 'error', () => {})
  const answers = [async () => { throw new Error('overloaded') }, async () => '  ', async () => 'Here are some ideas. '.repeat(20)]
  for (const answer of answers) assert.equal(await writeHook(script, 'english', answer), null)
})
