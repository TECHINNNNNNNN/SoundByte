import test from 'node:test'
import assert from 'node:assert/strict'
import { paidEpisodes } from './paidEpisodes.js'

const show = { id: 'gold', nextGenerationAt: new Date('2026-12-31T02:00:00Z') }
const again = { ...show, nextGenerationAt: new Date('2026-12-31T02:00:00Z') }
const nextDay = { ...show, nextGenerationAt: new Date('2027-01-01T02:00:00Z') }

test('an episode is paid while it is being made, and the one after it is not', () => {
  assert.equal(paidEpisodes.has(show), false)
  paidEpisodes.add(show)
  assert.equal(paidEpisodes.has(again), true)
  assert.equal(paidEpisodes.has(nextDay), false)

  paidEpisodes.delete(show)
  assert.equal(paidEpisodes.has(show), false)
})
