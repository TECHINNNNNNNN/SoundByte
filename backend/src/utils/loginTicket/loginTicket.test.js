import test from 'node:test'
import assert from 'node:assert/strict'
import { dropTicket, giveTicket, readTicket } from './loginTicket.js'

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

test('every login gets its own ticket', () => {
  assert.notEqual(giveTicket(browser()), giveTicket(browser()))
})

test("scripts on the page can't read it, and it runs out after 15 minutes", () => {
  const ann = browser()
  giveTicket(ann)
  const { httpOnly, maxAge } = ann.settings.loginTicket
  assert.equal(httpOnly, true)
  assert.equal(maxAge, 15 * 60 * 1000)
})

test('someone without cookies has no ticket', () => {
  assert.equal(readTicket({}), undefined)
  assert.equal(readTicket({ cookies: {} }), undefined)
})
