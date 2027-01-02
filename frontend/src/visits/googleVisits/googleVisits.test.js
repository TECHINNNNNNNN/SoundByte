import test, { beforeEach } from 'node:test'
import assert from 'node:assert/strict'
import { YEAR } from '../cookieAnswer/cookieAnswer.ts'
import { countForGoogle, forgetGoogle } from './googleVisits.ts'

const ID = 'G-TEST123'
let scripts, cookies

const goTo = (address) => (globalThis.location = new URL(address, 'https://example.com'))

beforeEach(() => {
  scripts = []
  cookies = []
  globalThis.window = {}
  goTo('/')
  globalThis.document = {
    referrer: 'https://example.com/confirm-email?token=secret',
    createElement: () => ({}),
    head: { append: (script) => scripts.push(script) },
    set cookie(cookie) {
      cookies.push(cookie)
    },
  }
})

const calls = () => window.dataLayer.map((call) => [...call])

test('loads Google once, and counts every page', () => {
  countForGoogle(ID, '/')
  countForGoogle(ID, '/about')
  assert.deepEqual(scripts.map(({ src }) => src), ['https://www.googletagmanager.com/gtag/js?id=G-TEST123'])
  const all = calls().map(([what]) => what)
  // 'js' starts Google's own counting, so what it may do and the clean address come first
  assert.deepEqual(all, ['consent', 'set', 'js', 'config', 'event', 'set', 'event'])
  assert.equal(calls().filter(([, what]) => what === 'page_view').length, 2)
})

test('Google never starts on a page with a secret in its address, but does on the next one', () => {
  for (const [address, path] of [
    ['/reset-password?token=secret', '/reset-password'],
    ['/digest/secret', '/digest/one'],
  ]) {
    goTo(address)
    countForGoogle(ID, path)
    assert.deepEqual(scripts, [], address)
  }
  goTo('/login')
  countForGoogle(ID, '/login')
  assert.equal(scripts.length, 1)
})

test('Google gets no secret codes, not from a later page and not from the one before', () => {
  countForGoogle(ID, '/')
  goTo('/digest/secret')
  countForGoogle(ID, '/digest/one')
  const pages = calls().filter(([what]) => what === 'set').map(([, page]) => page)
  assert.deepEqual(pages.map((page) => page.page_location), ['https://example.com/', 'https://example.com/digest/one'])
  for (const { page_referrer } of pages) assert.equal(page_referrer, 'https://example.com')
  assert.ok(!JSON.stringify(calls()).includes('secret'))
})

test('someone who typed the address came from nowhere', () => {
  document.referrer = ''
  countForGoogle(ID, '/')
  assert.equal(calls().find(([what]) => what === 'set')[1].page_referrer, '')
})

test('no ads, and the cookies last as long as the answer', () => {
  countForGoogle(ID, '/')
  const [, , allowed] = calls().find(([what]) => what === 'consent')
  for (const ads of ['ad_storage', 'ad_user_data', 'ad_personalization']) assert.equal(allowed[ads], 'denied')

  // some of Google's accounts listen to `config`, and some only to the first `set`
  const [, first] = calls().find(([what]) => what === 'set')
  const [, id, config] = calls().find(([what]) => what === 'config')
  assert.equal(id, ID)
  for (const settings of [first, config]) {
    assert.equal(settings.allow_google_signals, false)
    assert.equal(settings.send_page_view, false)
    assert.equal(settings.cookie_expires, YEAR)
  }
})

test('after a no Google is off and both cookies are gone, until the next yes', () => {
  countForGoogle(ID, '/')
  forgetGoogle(ID)
  assert.equal(window['ga-disable-G-TEST123'], true)
  assert.deepEqual(cookies, ['_ga=; path=/; max-age=0', '_ga_TEST123=; path=/; max-age=0'])

  countForGoogle(ID, '/')
  assert.equal(window['ga-disable-G-TEST123'], false)
  assert.equal(scripts.length, 1)
})
