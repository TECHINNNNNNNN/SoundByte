import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { YEAR } from '../../../../visits/cookieAnswer/cookieAnswer.ts'

const { parts } = JSON.parse(readFileSync(new URL('privacyWords.json', import.meta.url)).toString())
const words = parts.flatMap(({ lines }) => lines).join(' ')

const server = (path) => readFileSync(new URL(`../../../../../../backend/${path}`, import.meta.url)).toString()

test('it says how long the login cookies really last', () => {
  const cookies = server('src/utils/loginCookies/loginCookies.js')
  const [, days] = cookies.match(/REFRESH, refreshToken, .*maxAge: (\d+) \* 24 \* 60 \* 60 \* 1000/)
  assert.ok(words.includes(`away for ${days} days`))
})

test('it says how long the cookie for Google and GitHub really lasts', () => {
  const [, minutes] = server('src/utils/loginTicket/loginTicket.js').match(/maxAge: (\d+) \* 60 \* 1000/)
  assert.ok(words.includes(`lasts ${minutes} minutes`))
})

test("it says how long Google's cookies really last", () => {
  assert.equal(YEAR, 365 * 24 * 60 * 60)
  assert.ok(words.includes('until a year after your last visit'))
})

test('it names every company the server talks to', () => {
  const packages = Object.keys(JSON.parse(server('package.json')).dependencies)
  const companies = {
    '@ai-sdk/openai': 'OpenAI',
    '@aws-sdk/client-s3': 'Amazon',
    '@google/genai': 'Google',
    'passport-github2': 'GitHub',
    resend: 'Resend',
    stripe: 'Stripe',
  }
  for (const [name, company] of Object.entries(companies)) {
    assert.ok(packages.includes(name), `${name} is gone, so maybe ${company} is too`)
    assert.ok(words.includes(company))
  }
})

// On a narrow phone it would stand alone at the start of the next line
test('no full stop or comma right after a link', () => {
  assert.doesNotMatch(words, /\]\([^)]+\)[.,]/)
})
