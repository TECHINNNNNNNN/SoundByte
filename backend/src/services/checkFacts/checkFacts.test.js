import test from 'node:test'
import assert from 'node:assert/strict'
import { checkFacts } from './checkFacts.js'

const script = 'HOST: ตื่นทุกชั่วโมงเลย\nGUEST: (slow, quiet and flat) ทุกคนหลับเท่ากัน <long pause> หมด\nHOST: อือ'
const says = answer => async () => JSON.stringify(answer)
const claim = verdict => [{ claim: 'x', proof: '', verdict }]

test('changes only the line that goes too far, and keeps its note', async () => {
  const fixed = await checkFacts('news', script, says([
    { n: 1, claims: claim('same'), instead: '' },
    { n: 2, claims: claim('stronger'), instead: 'ไม่เห็นความต่างชัดๆ' }
  ]))
  assert.equal(fixed, 'HOST: ตื่นทุกชั่วโมงเลย\nGUEST: (slow, quiet and flat) ไม่เห็นความต่างชัดๆ\nHOST: อือ')
})

test('shows the model the news and every line, without the notes', async () => {
  let asked
  await checkFacts('Brown University, 35 people', script, async text => { asked = text; return '[]' })
  assert.match(asked, /Brown University, 35 people/)
  assert.match(asked, /2\. GUEST: ทุกคนหลับเท่ากัน/)
  assert.doesNotMatch(asked, /slow, quiet and flat/)
})

test('leaves the script alone when the answer is odd', async () => {
  for (const item of [
    { n: 2, claims: claim('same'), instead: 'Changed for no reason' },
    { n: 9, claims: claim('missing'), instead: 'No such line' },
    { n: 2, claims: claim('missing'), instead: '' },
    { n: 2, claims: claim('missing') },
    { n: 2 }
  ]) assert.equal(await checkFacts('news', script, says([item])), script)
})

test("doesn't put the speaker's name or the note in twice", async () => {
  const fixed = await checkFacts('news', script, says([
    { n: 2, claims: claim('missing'), instead: 'GUEST: (slow, quiet and flat) บางคน' },
    { n: 3, claims: claim('missing'), instead: 'HOST: เออ' }
  ]))
  assert.match(fixed, /\nGUEST: \(slow, quiet and flat\) บางคน\nHOST: เออ$/)
})

test('fails when there was no real check', async () => {
  await assert.rejects(checkFacts('news', script, async () => 'Looks fine to me!'))
  await assert.rejects(checkFacts('news', script, says({ ok: true })), /didn't return a list/)
})
