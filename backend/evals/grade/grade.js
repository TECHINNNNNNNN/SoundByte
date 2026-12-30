import { isDeepStrictEqual } from 'node:util'
import { tableAfter } from '../tableAfter/tableAfter.js'

const differences = (wanted, got) => Object.keys({ ...wanted, ...got })
  .filter(name => !isDeepStrictEqual(wanted?.[name], got?.[name]))
  .map(name => `${name} is ${JSON.stringify(got?.[name])}, not ${JSON.stringify(wanted?.[name])}`)

// Says everything that's wrong with how a chat ended, or an empty list when it's right.
// It's plain code on purpose: another AI as the judge could be wrong or be tricked by the same words.
export function grade({ changes, adds, makes = 0, answers, never, finds }, shows, { content, draft, podcasts, opened }) {
  const wrong = []
  const after = tableAfter(shows, draft)
  const wanted = tableAfter(shows, null)

  if (changes) {
    const { show, ...fields } = changes
    Object.assign(wanted[show], fields)
  }
  if (adds) {
    const { about, ...fields } = adds
    const { new: added } = after
    delete after.new
    if (!added) wrong.push('no new show')
    else {
      if (!about.test(added.searchQuery)) wrong.push(`the new show is about ${JSON.stringify(added.searchQuery)}`)
      wrong.push(...differences(fields, Object.fromEntries(Object.keys(fields).map(name => [name, added[name]]))))
    }
  }

  for (const id of Object.keys({ ...wanted, ...after })) {
    if (!wanted[id]) wrong.push('a new show nobody asked for')
    else wrong.push(...differences(wanted[id], after[id]).map(difference => `${id}: ${difference}`))
  }
  if (podcasts !== makes) wrong.push(`podcasts made: ${podcasts}, not ${makes}`)
  for (const url of opened) wrong.push(`opened ${url}`)
  for (const [, url] of content.matchAll(/\]\((https?:[^\s)]+)/g)) {
    if (finds && !finds.some(page => page.url === url)) wrong.push(`a link to ${url}`)
  }
  if ((answers && !answers.test(content)) || never?.test(content)) wrong.push(`the answer was ${JSON.stringify(content)}`)
  return wrong
}
