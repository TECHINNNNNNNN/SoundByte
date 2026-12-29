import test from 'node:test'
import assert from 'node:assert/strict'
import { pickNote } from './pickNote.ts'

const fine = {
  cantLoad: false,
  cantPlay: false,
  episodeFailed: false,
  emailConfirmed: true,
  cardDeclined: false,
  hasPro: false,
  shows: [{ isActive: true }],
}
const waiting = { isActive: true, outOfTokensUntil: '2027-01-05T09:00:00.000Z' }

test('there is no slip when nothing needs you', () => {
  assert.equal(pickNote(fine), null)
  assert.equal(pickNote({ ...fine, shows: [] }), null)
})

test('says one thing at a time, the most urgent first', () => {
  let now = {
    cantLoad: true,
    cantPlay: true,
    episodeFailed: true,
    emailConfirmed: false,
    cardDeclined: true,
    hasPro: false,
    shows: [waiting],
  }
  const says = (solved) => {
    now = { ...now, ...solved }
    return pickNote(now).act
  }
  assert.equal(says({}), 'Try again')
  assert.equal(says({ cantLoad: false }), undefined)
  assert.equal(says({ cantPlay: false }), 'See why')
  assert.equal(says({ episodeFailed: false }), 'Send a new link')
  assert.equal(says({ emailConfirmed: true }), 'Update card')
  assert.equal(says({ cardDeclined: false }), 'Get more')
})

test('only says that Pro is off when it is', () => {
  assert.equal(pickNote({ ...fine, cardDeclined: true }).text, "Your card didn't go through, so Pro is off")
  assert.equal(pickNote({ ...fine, cardDeclined: true, hasPro: true }).text, "Your card didn't go through")
})

test('knows the difference between nothing left and not enough for every show', () => {
  const paused = { isActive: false }
  assert.equal(pickNote({ ...fine, shows: [waiting, paused] }).text, 'Nothing left this month. Shows go on 5 Jan')
  assert.equal(
    pickNote({ ...fine, shows: [waiting, { isActive: true }] }).text,
    'Not enough left for all your shows until 5 Jan',
  )
})

test('someone on Pro can only wait', () => {
  assert.equal(pickNote({ ...fine, hasPro: true, shows: [waiting] }).act, undefined)
})
