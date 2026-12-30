import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { loadImage } from '@napi-rs/canvas'
import { drawBill } from './drawBill.js'

const bill = { name: 'Serie A this week', hook: 'ทีมที่ไม่แพ้ใคร', facts: ['Friends, Thai, 5 min', 'Next: Mon 4 Jan, 09:00'] }

// A painter that does something else
async function painter(t, code) {
  const folder = await mkdtemp(join(tmpdir(), 'painter-'))
  t.after(() => rm(folder, { recursive: true }))
  const program = join(folder, 'painter.mjs')
  await writeFile(program, code)
  return program
}

test('returns a JPG of the table', async () => {
  const picture = await drawBill(bill)
  assert.equal(picture.subarray(0, 3).toString('hex'), 'ffd8ff')
  const { width, height } = await loadImage(picture)
  assert.deepEqual([width, height], [1200, 1597])
})

test('draws the same bill the same way, and another one differently', async () => {
  const [one, again, other] = await Promise.all([drawBill(bill), drawBill(bill), drawBill({ ...bill, name: 'Space' })])
  assert.ok(one.equals(again))
  assert.ok(!one.equals(other))
})

test('says why when the painter crashes', async t => {
  const program = await painter(t, 'throw new Error("no more paint")')
  await assert.rejects(drawBill(bill, { program }), /The painter stopped \(1\).*no more paint/s)
})

test('stops a painter that takes too long', async t => {
  const program = await painter(t, 'setInterval(() => {}, 1000)')
  await assert.rejects(drawBill(bill, { program, limit: 300 }), /SIGKILL/)
})

test("doesn't give the painter our keys", async t => {
  process.env.SECRET_FOR_THIS_TEST = 'secret'
  t.after(() => { delete process.env.SECRET_FOR_THIS_TEST })
  const program = await painter(t, 'process.stdout.write(process.env.SECRET_FOR_THIS_TEST ?? "nothing")')
  assert.equal((await drawBill(bill, { program })).toString(), 'nothing')
})
