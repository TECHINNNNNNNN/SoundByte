import test from 'node:test'
import assert from 'node:assert/strict'
import { checkFacts } from './checkFacts.js'

const script = 'HOST: ตื่นทุกชั่วโมงเลย\nGUEST: (slow, quiet and flat) ทุกคนหลับเท่ากัน <long pause> หมด\nHOST: อือ'
const says = answer => async () => JSON.stringify(answer)
const extra = ['หมด']

test('changes only the line that goes too far, and keeps its note', async () => {
  const fixed = await checkFacts('news', script, says([
    { n: 1, news: 'woke up every hour', extra: [], instead: '' },
    { n: 2, news: 'no clear difference', extra, instead: 'ไม่เห็นความต่างชัดๆ' }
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
    { n: 2, extra: [], instead: 'Changed for no reason' },
    { n: 9, extra, instead: 'No such line' },
    { n: 2, extra, instead: '' },
    { n: 2, extra },
    { n: 2 }
  ]) assert.equal(await checkFacts('news', script, says([item])), script)
})

test('reads the list with ``` before or after it', async () => {
  const list = JSON.stringify([{ n: 3, extra, instead: 'เออ' }])
  for (const answer of [`${list}\n\`\`\``, `\`\`\`json\n${list}\n\`\`\``]) {
    assert.match(await checkFacts('news', script, async () => answer), /\nHOST: เออ$/)
  }
})

test("doesn't put the speaker's name or the note in twice", async () => {
  const fixed = await checkFacts('news', script, says([
    { n: 2, extra, instead: 'GUEST: (slow, quiet and flat) บางคน' },
    { n: 3, extra, instead: 'HOST: เออ' }
  ]))
  assert.match(fixed, /\nGUEST: \(slow, quiet and flat\) บางคน\nHOST: เออ$/)
})

test('keeps the opening line and bold names of a news script', async () => {
  const news = 'Two experts in a studio.\n\n**HOST:** What broke?\n\n**GUEST:** A pump. They fixed it.'
  const fixed = await checkFacts('news', news, says([
    { n: 3, extra: ['They fixed it'], instead: '**GUEST:** A pump. They started on it.' }
  ]))
  assert.equal(fixed, 'Two experts in a studio.\n**HOST:** What broke?\n**GUEST:** A pump. They started on it.')
})

test('fails when there was no real check', async () => {
  await assert.rejects(checkFacts('news', script, async () => 'Looks fine to me!'))
  await assert.rejects(checkFacts('news', script, says({ ok: true })), /didn't return a list/)
})
