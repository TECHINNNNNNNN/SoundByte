import test from 'node:test'
import assert from 'node:assert/strict'
import { keepNewestCheckout } from './keepNewestCheckout.js'

const stripeWith = pages => ({
  checkout: {
    sessions: {
      list: async ({ customer }) => ({ data: customer === 'cus_ann' ? pages.filter(({ status }) => status === 'open') : [] }),
      expire: async id => { pages.find(page => page.id === id).status = 'expired' }
    }
  }
})
const open = (id, created) => ({ id, created, status: 'open' })
const stillOpen = pages => pages.filter(({ status }) => status === 'open').map(({ id }) => id)

test('only the newest page stays open', async () => {
  const pages = [open('b', 20), open('c', 30), open('a', 10)]
  assert.equal((await keepNewestCheckout(stripeWith(pages), 'cus_ann')).id, 'c')
  assert.deepEqual(stillOpen(pages), ['c'])
})

test('two tabs pick the same one, also when the pages are from the same second', async () => {
  for (const pages of [[open('a', 10), open('b', 10)], [open('b', 10), open('a', 10)]]) {
    const stripe = stripeWith(pages)
    const kept = await Promise.all([keepNewestCheckout(stripe, 'cus_ann'), keepNewestCheckout(stripe, 'cus_ann')])
    assert.deepEqual(kept.map(({ id }) => id), ['b', 'b'])
    assert.deepEqual(stillOpen(pages), ['b'])
  }
})

test('gives nothing back when no page is open', async () => {
  assert.equal(await keepNewestCheckout(stripeWith([]), 'cus_ann'), undefined)
})
