import test from 'node:test'
import assert from 'node:assert/strict'
import { sitemap } from './sitemap.ts'

test('it lists the whole address of every page', () => {
  const list = sitemap('shop.test', ['/', '/about'])
  assert.ok(list.startsWith('<?xml'))
  assert.deepEqual(
    [...list.matchAll(/<loc>(.*?)<\/loc>/g)].map(([, address]) => address),
    ['https://shop.test/', 'https://shop.test/about'],
  )
})
