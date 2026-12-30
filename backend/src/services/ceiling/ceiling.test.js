import test from 'node:test'
import assert from 'node:assert/strict'
import { ceiling } from './ceiling.js'

test('everything has to fit in the month', () => {
  assert.equal(ceiling({ limit: 50000, allocated: 0 }, 5000), 45000)
})

test("what's kept for other episodes isn't there to spend", () => {
  assert.equal(ceiling({ limit: 50000, allocated: 20000 }, 5000), 25000)
  assert.equal(ceiling({ limit: 50000, allocated: 20000 }, 5000, 2000), 27000)
})

test('an episode we kept tokens for may go a tenth over the limit, and no further', () => {
  assert.equal(ceiling({ limit: 50000, allocated: 20000 }, 5000, 20000), 50000)
  assert.equal(ceiling({ limit: 500000, allocated: 5000 }, 5000, 5000), 545000)
})
