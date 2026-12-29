import test, { beforeEach } from 'node:test'
import assert from 'node:assert/strict'
import { savedWish, saveWish, wantsPro, WANTS_PRO } from './proWish.ts'

const useStorage = (value) => Object.defineProperty(globalThis, 'sessionStorage', { value, configurable: true })

beforeEach(() => {
  const saved = new Map()
  useStorage({
    getItem: (key) => saved.get(key) ?? null,
    setItem: (key, value) => saved.set(key, value),
    removeItem: (key) => saved.delete(key),
  })
})

test('only "Get Pro" is a wish for Pro', () => {
  assert.equal(wantsPro(WANTS_PRO), true)
  assert.equal(wantsPro('?from=mail&plan=pro'), true)
  for (const search of ['', '?plan=free', '?pro']) assert.equal(wantsPro(search), false)
})

test('the wish survives a Google login', () => {
  assert.equal(savedWish(), '')
  saveWish(WANTS_PRO)
  assert.equal(savedWish(), WANTS_PRO)
})

test('someone who then starts free is not sent to the payment page', () => {
  saveWish(WANTS_PRO)
  saveWish('')
  assert.equal(savedWish(), '')
})

test('a browser that blocks storage breaks nothing', () => {
  const blocked = () => {
    throw new Error('blocked')
  }
  useStorage({ getItem: blocked, setItem: blocked, removeItem: blocked })
  saveWish(WANTS_PRO)
  assert.equal(savedWish(), '')
})
