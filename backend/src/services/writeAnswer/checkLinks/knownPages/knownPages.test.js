import test from 'node:test'
import assert from 'node:assert/strict'
import { knownPages } from './knownPages.js'

const ID = '0623d819e8b66487020f87b498a89173'
const find = (found, asked) => {
  const pages = knownPages()
  pages.add([].concat(found))
  return pages.find(asked)
}

test('knows a page by a slightly different address, and gives back the one from the search', () => {
  const story = 'https://www.news.example/gold?utm_source=openai'
  for (const asked of ['https://www.news.example/gold', 'http://news.example/gold/', 'https://news.example/gold?reader=my-shows', 'https://news.example/gold#my-shows', 'https://news.example/gold?utm_source=my-shows']) {
    assert.equal(find(story, asked), story)
  }
  assert.equal(find('https://a.example/x?from=home', 'https://a.example/x'), 'https://a.example/x?from=home')
})

test('knows the long and the short address of the same story', () => {
  const short = `https://apnews.com/article/${ID}`
  assert.equal(find(short, `https://apnews.com/article/prisoners-swap-${ID}`), short)
  assert.equal(find(short, `https://evil.example/article/${ID}`), undefined)
})

test("half an address isn't a page", () => {
  assert.equal(find('https://a.example/the-op...', 'https://a.example/the-op...'), undefined)
  assert.equal(find('https://a.example/the-op…', 'https://a.example/the-op…'), undefined)
})

test("doesn't mix up two pages", () => {
  const both = ['https://a.example/story?id=1', 'https://a.example/story?id=2']
  assert.equal(find(both, 'https://a.example/story?id=2'), both[1])
  assert.equal(find(both, 'https://a.example/story?id=3'), undefined)
  assert.equal(find(both, 'https://a.example/other'), undefined)
  assert.equal(find(both, 'https://a.example.evil.example/story?id=1'), undefined)
  assert.equal(find(both, 'nonsense'), undefined)
})
