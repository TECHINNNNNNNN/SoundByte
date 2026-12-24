import test from 'node:test'
import assert from 'node:assert/strict'
import { digestTextProblem } from './digestTextProblem.js'

const fine = { title: 'Space', searchQuery: 'space news' }

test('takes normal text, up to 255 characters', () => {
  assert.equal(digestTextProblem(fine), null)
  assert.equal(digestTextProblem({ title: 'a'.repeat(255), searchQuery: 'ข่าวอวกาศ 🚀' }), null)
})

test('refuses text that is too long', () => {
  assert.match(digestTextProblem({ ...fine, title: 'a'.repeat(256) }), /Title can't be longer/)
  assert.match(digestTextProblem({ ...fine, searchQuery: 'a'.repeat(256) }), /Topic can't be longer/)
})

test('refuses blank text or something that is not text', () => {
  for (const bad of ['', '   ', undefined, null, 42, true, ['x'], { set: 'x' }]) {
    assert.match(digestTextProblem({ ...fine, title: bad }), /Title is required/)
    assert.match(digestTextProblem({ ...fine, searchQuery: bad }), /Topic is required/)
  }
})
