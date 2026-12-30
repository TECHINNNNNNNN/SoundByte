import test from 'node:test'
import assert from 'node:assert/strict'
import { draftSoFar } from './draftSoFar.js'

test('gives the fields that are finished, and leaves out the one that is still being written', async () => {
  assert.deepEqual(await draftSoFar(''), {})
  assert.deepEqual(await draftSoFar('{"title":"Serie'), {})
  assert.deepEqual(await draftSoFar('{"title":"Serie A","mood":"spi'), { title: 'Serie A' })
  assert.deepEqual(await draftSoFar('{"title":"Serie A","mood":"spicy","hosts":null'), { title: 'Serie A', mood: 'spicy' })
})

test('keeps the days back until the time is there too', async () => {
  const days = '{"title":"Serie A","frequency":"weekly","weekday":"friday","time":"08:00"'
  assert.deepEqual(await draftSoFar(days), { title: 'Serie A' })
  assert.deepEqual(await draftSoFar(`${days},"audioLength":5`), {
    title: 'Serie A', frequency: 'weekly', weekday: 'friday', time: '08:00'
  })
})
