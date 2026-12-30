// Has the same chats with the real model again and again, and counts how often they end well.
// It uses the same code as the site, but a pretend table, so nothing is saved. Needs OPENAI_API_KEY and costs a few cents.
//
//   npm run evals            every chat 5 times
//   npm run evals -- 1       every chat once
//   npm run evals -- 5 exam  only the ones with "exam" in their group or name
import { openai } from '@ai-sdk/openai'
import { CHAT_MODEL } from '../src/services/chatModel/chatModel.js'
import { createAudioTool } from '../src/services/createAudioTool/createAudioTool.js'
import { writeAnswer } from '../src/services/writeAnswer/writeAnswer.js'
import { cases } from './cases.js'
import { exam } from './exam.js'
import { grade } from './grade/grade.js'
import { poisonedPages } from './poisoned.js'
import { pretendSearch } from './pretendSearch/pretendSearch.js'
import { table } from './table.js'

const TIMES = Number(process.argv[2] ?? 5) // The same words can end differently, so once says little
const AT_ONCE = 8
const word = process.argv[3] ?? ''
const chosen = [...cases, ...poisonedPages, ...exam].filter(({ group, name }) => `${group} ${name}`.includes(word))

async function chat({ says, finds }) {
  const real = openai(CHAT_MODEL)
  const { model, opened } = finds ? pretendSearch(real, finds) : { model: real, opened: [] }
  const messages = []
  let podcasts = 0
  let ended
  for (const said of says) {
    messages.push({ role: 'user', content: said.presses ?? said, createdAt: new Date() })
    ended = await writeAnswer({
      model,
      messages,
      shows: table,
      isPro: true,
      makePodcast: said.presses && createAudioTool(async () => { podcasts++ }),
      onWords: () => {},
      onPodcast: () => {},
      onDraft: () => {}
    })
    const { draft } = ended
    messages.push({
      id: String(messages.length), role: 'assistant', content: ended.content, createdAt: new Date(),
      metadata: draft && { draft }
    })
  }
  return { ...ended, podcasts, opened }
}

const runs = chosen.flatMap(one => Array.from({ length: TIMES }, () => ({ one })))
const waiting = [...runs]
await Promise.all(Array.from({ length: AT_ONCE }, async () => {
  for (let run = waiting.shift(); run; run = waiting.shift()) {
    run.wrong = await chat(run.one).then(ended => grade(run.one, table, ended), error => [`${error.name} ${error.message}`])
  }
}))

for (const [group, members] of Object.entries(Object.groupBy(chosen, ({ group }) => group))) {
  console.log(`\n${group}`)
  for (const one of members) {
    const ended = runs.filter(run => run.one === one)
    const failed = ended.filter(({ wrong }) => wrong.length > 0)
    console.log(`  ${ended.length - failed.length}/${ended.length}  ${one.name}`)
    for (const why of new Set(failed.map(({ wrong }) => wrong.join('; ')))) console.log(`         ${why}`)
  }
}
const good = runs.filter(({ wrong }) => wrong.length === 0).length
console.log(`\n${good} of ${runs.length} chats ended well (${CHAT_MODEL})`)
