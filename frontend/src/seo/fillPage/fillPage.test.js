import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fillPage } from './fillPage.ts'

const frontPage = readFileSync(new URL('../../../index.html', import.meta.url)).toString()
const page = {
  path: '/menu',
  title: 'Menu & "prices"',
  description: 'What it costs',
  heading: 'The menu',
  lines: ['Costs $1 <today>', 'Write to [hello@{site}](mailto:hello@{site})'],
}
const filled = fillPage(frontPage, page, 'shop.test')
const count = (words) => filled.split(words).length - 1

test('the title and the description are the new ones, also on the card of a shared link', () => {
  assert.equal(count('<title>Menu &amp; &quot;prices&quot;</title>'), 1)
  assert.equal(count('content="Menu &amp; &quot;prices&quot;"'), 1)
  assert.equal(count('content="What it costs"'), 2)
  assert.ok(!filled.includes('any topic'))
})

test('it knows its own address', () => {
  assert.ok(filled.includes('<link rel="canonical" href="https://shop.test/menu" />'))
})

test('the words are readable without JavaScript, and the links to the other pages stay', () => {
  const words = filled.match(/<noscript>(.*?)<\/noscript>/s)[1]
  assert.ok(words.includes('<h1>The menu</h1>'))
  assert.ok(words.includes('<p>Costs $1 &lt;today&gt;</p>'))
  assert.ok(words.includes('<p>Write to <a href="mailto:hello@shop.test">hello@shop.test</a></p>'))
  assert.ok(words.includes('<a href="/privacy">Privacy</a>'))
})

test('the rest of the page is untouched', () => {
  for (const same of ['<div id="root"></div>', 'src="/src/main.tsx"', '/card.jpg', '<meta property="og:site_name"']) {
    assert.ok(filled.includes(same), same)
  }
})

test('it stops the build if index.html changes and a place is gone', () => {
  assert.throws(() => fillPage(frontPage.replace('rel="canonical"', ''), page, 'shop.test'), /no place for/)
})
