import test from 'node:test'
import assert from 'node:assert/strict'
import { setImmediate as aMoment } from 'node:timers/promises'
import { arrived } from './arrived.ts'

const picture = () => {
  const { promise, resolve, reject } = Promise.withResolvers()
  return { decode: () => promise, load: resolve, fail: reject }
}

const watch = (pictures) => {
  const state = { done: false }
  arrived(() => [...pictures]).then(() => (state.done = true))
  return state
}

test('it waits for the last picture', async () => {
  const [wall, knob] = [picture(), picture()]
  const state = watch([wall, knob])

  knob.load()
  await aMoment()
  assert.equal(state.done, false)

  wall.load()
  await aMoment()
  assert.equal(state.done, true)
})

test('it also waits for a picture that joins later', async () => {
  const [wall, signUp] = [picture(), picture()]
  const pictures = [wall]
  const state = watch(pictures)

  pictures.push(signUp)
  wall.load()
  await aMoment()
  assert.equal(state.done, false)

  signUp.load()
  await aMoment()
  assert.equal(state.done, true)
})

test('a broken picture does not hold up the others', async () => {
  const [wall, knob] = [picture(), picture()]
  const state = watch([wall, knob])

  knob.fail(new Error('not found'))
  wall.load()
  await aMoment()
  assert.equal(state.done, true)
})
