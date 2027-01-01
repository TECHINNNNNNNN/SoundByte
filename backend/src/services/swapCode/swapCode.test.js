import test from 'node:test'
import assert from 'node:assert/strict'
import { swapCode } from './swapCode.js'
import { giveCode } from '../giveCode/giveCode.js'
import { challengeFor } from '../../utils/loginChallenge/loginChallenge.js'

process.env.JWT_SECRET = 'test'

const SECRET = 'only on the phone'

// The tables in memory. Like the real ones, a transaction does everything or nothing.
function fakeDb() {
  const db = { codes: [], sessions: [] }
  const gone = code => Object.assign(new Error('gone'), { code })
  db.verificationToken = {
    create: async ({ data }) => { db.codes.push(data) },
    findUnique: async ({ where }) => db.codes.find(({ token }) => token === where.token) ?? null,
    deleteMany: async ({ where }) => { db.codes = db.codes.filter(({ expires }) => expires >= where.expires.lt) },
    delete: ({ where }) => () => {
      if (!db.codes.some(({ token }) => token === where.token)) throw gone('P2025')
      db.codes = db.codes.filter(({ token }) => token !== where.token)
    }
  }
  db.session = {
    create: ({ data }) => () => {
      if (data.userId === 'deleted') throw gone('P2003')
      db.sessions.push(data)
    }
  }
  db.$transaction = async steps => {
    const before = [[...db.codes], [...db.sessions]]
    try {
      steps.forEach(step => step())
    } catch (error) {
      [db.codes, db.sessions] = before
      throw error
    }
  }
  return db
}

async function codeFor(t, userId = 'ann') {
  t.mock.timers.enable({ apis: ['Date'], now: new Date('2027-01-01T09:00:00Z') })
  const db = fakeDb()
  return { db, code: await giveCode(db, userId, challengeFor(SECRET)) }
}

test('the code and the secret together give a login, for the right person', async t => {
  const { db, code } = await codeFor(t)
  const tokens = await swapCode(db, code, SECRET)
  assert.ok(tokens.accessToken && tokens.refreshToken)
  assert.deepEqual(db.sessions.map(({ userId }) => userId), ['ann'])
})

test('it only works once', async t => {
  const { db, code } = await codeFor(t)
  await swapCode(db, code, SECRET)
  assert.equal(await swapCode(db, code, SECRET), null)
  assert.equal(db.sessions.length, 1)
})

test('twice at the same moment is one login too', async t => {
  const { db, code } = await codeFor(t)
  const answers = await Promise.all([swapCode(db, code, SECRET), swapCode(db, code, SECRET)])
  assert.equal(answers.filter(Boolean).length, 1)
  assert.equal(db.sessions.length, 1)
})

test("someone who caught the code can't use it, and the phone still can", async t => {
  const { db, code } = await codeFor(t)
  for (const secret of ['a guess', '', challengeFor(SECRET), undefined, [SECRET]]) {
    assert.equal(await swapCode(db, code, secret), null)
  }
  assert.ok(await swapCode(db, code, SECRET))
})

test('after a minute it no longer works', async t => {
  const { db, code } = await codeFor(t)
  t.mock.timers.tick(60 * 1000)
  assert.equal(await swapCode(db, code, SECRET), null)
})

test('an account that was deleted in the meantime gets no login', async t => {
  const { db, code } = await codeFor(t, 'deleted')
  assert.equal(await swapCode(db, code, SECRET), null)
})

test('nonsense is a no', async t => {
  const { db } = await codeFor(t)
  for (const code of [undefined, null, '', 5, {}, ['a']]) assert.equal(await swapCode(db, code, SECRET), null)
})
