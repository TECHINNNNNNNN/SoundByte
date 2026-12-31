import test from 'node:test'
import assert from 'node:assert/strict'
import { afterFailure } from './afterFailure.js'

const at = time => new Date(`2027-01-${time}:00Z`)
const daily = { frequency: 'daily', timezone: 'UTC', preferredHour: 9, nextGenerationAt: at('04T09:00'), waitUntil: null }

// Fails every time it's tried, a minute after it starts. Returns when it was tried, and what's left at the end.
function failAlways(digest, firstTry) {
  const tries = []
  let show = digest
  let start = firstTry
  while (tries.length < 10) {
    tries.push(start)
    const changes = afterFailure(show, new Date(start.getTime() + 60 * 1000))
    show = { ...show, ...changes }
    if (changes.nextGenerationAt) break
    start = changes.waitUntil
  }
  return { tries, show }
}

test('two tries before it is due and two after, then the next episode', () => {
  const { tries, show } = failAlways(daily, at('04T08:30'))
  assert.deepEqual(tries, [at('04T08:30'), at('04T08:46'), at('04T09:47'), at('04T10:48')])
  assert.deepEqual(show.nextGenerationAt, at('05T09:00'))
  assert.equal(show.waitUntil, null)
})

test('a first episode that was ordered right away gets three tries', () => {
  const { tries, show } = failAlways(daily, at('04T09:00'))
  assert.deepEqual(tries, [at('04T09:00'), at('04T09:16'), at('04T10:17')])
  assert.deepEqual(show.nextGenerationAt, at('05T09:00'))
})

test('weekly waits for the next week', () => {
  assert.deepEqual(failAlways({ ...daily, frequency: 'weekly' }, at('04T08:30')).show.nextGenerationAt, at('11T09:00'))
})

test('does not lose a day around midnight', () => {
  const late = { ...daily, preferredHour: 23, nextGenerationAt: at('04T23:00') }
  assert.deepEqual(failAlways(late, at('04T22:30')).show.nextGenerationAt, at('05T23:00'))

  const early = { ...daily, preferredHour: 0, preferredMinute: 10, nextGenerationAt: at('05T00:10') }
  assert.deepEqual(failAlways(early, at('04T23:40')).show.nextGenerationAt, at('06T00:10'))
})
