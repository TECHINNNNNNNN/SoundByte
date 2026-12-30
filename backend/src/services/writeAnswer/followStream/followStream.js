import { isDeepStrictEqual } from 'node:util'
import { draftSoFar } from '../draftSoFar/draftSoFar.js'

// Follows the model while it answers, and passes on its words, or the show it writes down, as they come.
// `pens` are the tools it writes shows with, and `read` turns what they wrote into a draft, or null if it's nothing.
// `links` comes from checkLinks, and every word goes past it.
// Once it has searched, whatever it writes down is nothing, because a web page could have told it to.
// Gives back the whole answer and how often it searched, or throws if it broke off halfway.
export async function followStream(stream, { pens, read, links, onWords, onPodcast, onDraft }) {
  let answer = ''
  let isNewStep = false
  let ending
  let draft = null
  let usedPen = false
  let searches = 0
  let writing = null // The draft that's still coming: its id, the pen, the JSON so far, and what we passed on
  const say = words => {
    if (!words) return
    answer += words
    onWords(words)
  }
  for await (const part of stream) {
    if (part.type === 'error') throw part.error
    if (part.type === 'start-step') isNewStep = true
    if (part.type === 'tool-input-start' && part.toolName === 'makePodcast') onPodcast()
    if (part.type === 'tool-input-start' && pens.includes(part.toolName)) {
      writing = { id: part.id, pen: part.toolName, json: '', sent: {} }
    }
    if (part.type === 'tool-input-delta' && part.id === writing?.id) {
      writing.json += part.delta
      const soFar = searches ? null : read(writing.pen, await draftSoFar(writing.json))
      if (soFar && !isDeepStrictEqual(soFar, writing.sent)) onDraft(writing.sent = soFar)
    }
    // When it wrote something that isn't allowed, it hears about that and answers in words in the next step
    if (part.type === 'tool-call' && pens.includes(part.toolName) && !part.invalid) {
      usedPen = true
      draft = searches ? null : read(part.toolName, part.input)
      if (draft && !isDeepStrictEqual(draft, writing?.sent)) onDraft(draft)
    }
    if (part.type === 'tool-result' && part.toolName === 'web_search') {
      searches++
      links.add((part.output.sources ?? []).flatMap(({ url }) => url ?? [])) // A live score or the weather has no address
    }
    if (part.type === 'finish') ending = part.finishReason
    if (part.type === 'text-delta' && part.text) {
      say(links.pass(isNewStep && answer ? `\n\n${part.text}` : part.text))
      isNewStep = false
    }
  }
  say(links.rest())

  // Nobody runs a pen, so using one ends the answer
  const isWhole = usedPen ? ending === 'tool-calls' : answer && ending === 'stop'
  if (!isWhole) throw new Error(`The answer broke off (${ending})`)
  return { answer, draft, searches }
}
