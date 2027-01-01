import test from 'node:test'
import assert from 'node:assert/strict'
import { challengeIn, dropTicket, giveTicket, readTicket } from './loginTicket.js'

// Keeps cookies the way a browser would
function browser() {
  const cookies = {}
  const settings = {}
  return {
    cookies,
    settings,
    cookie: (name, value, options) => {
      cookies[name] = value
      settings[name] = options
    },
    clearCookie: (name, options) => {
      const { path } = settings[name]
      if (path === options.path) delete cookies[name]
    },
  }
}

test('the browser keeps the ticket it was given, until it is dropped', () => {
  const ann = browser()
  const ticket = giveTicket(ann)
  assert.equal(readTicket(ann), ticket)
  dropTicket(ann)
  assert.equal(readTicket(ann), undefined)
})

test('every login gets its own ticket, and nobody can guess it from the clock or Math.random', t => {
  t.mock.method(Date, 'now', () => 0)
  t.mock.method(Math, 'random', () => 0.5)
  const tickets = Array.from({ length: 1000 }, () => giveTicket(browser()))
  assert.equal(new Set(tickets).size, 1000)
})

test('a ticket is long, and fits in a link as it is', () => {
  const ticket = giveTicket(browser())
  assert.equal(Buffer.from(ticket, 'base64url').length, 32)
  assert.equal(encodeURIComponent(ticket), ticket)
})

test("scripts on the page can't read it, and it runs out after 15 minutes", () => {
  const ann = browser()
  giveTicket(ann)
  const { httpOnly, maxAge } = ann.settings.loginTicket
  assert.equal(httpOnly, true)
  assert.equal(maxAge, 15 * 60 * 1000)
})

test("the app's challenge travels in the ticket, and the website's ticket has none", () => {
  const challenge = 'E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM'
  const ticket = giveTicket(browser(), challenge)
  assert.equal(challengeIn(ticket), challenge)
  assert.equal(encodeURIComponent(ticket), ticket)
  assert.notEqual(giveTicket(browser(), challenge), ticket)
  for (const other of [giveTicket(browser()), undefined, '', ['a.b', 'a.b']]) {
    assert.equal(challengeIn(other), undefined)
  }
})

test('someone without cookies has no ticket', () => {
  assert.equal(readTicket({}), undefined)
  assert.equal(readTicket({ cookies: {} }), undefined)
})
