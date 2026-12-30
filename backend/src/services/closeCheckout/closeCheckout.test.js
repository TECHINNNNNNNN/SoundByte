import test from 'node:test'
import assert from 'node:assert/strict'
import { closeCheckout } from './closeCheckout.js'

const stripeWith = page => ({
  checkout: {
    sessions: {
      expire: async () => {
        if (page.status !== 'open') throw new Error('Only open pages can be closed')
        page.status = 'expired'
      },
      retrieve: async () => page
    }
  }
})

test('closes an open page, and is fine with one that is closed already', async () => {
  for (const status of ['open', 'expired']) {
    const page = { status }
    await closeCheckout(stripeWith(page), 'page')
    assert.equal(page.status, 'expired')
  }
})

test('passes the error on when the page was just paid', async () => {
  await assert.rejects(closeCheckout(stripeWith({ status: 'complete' }), 'page'), /Only open pages/)
})
