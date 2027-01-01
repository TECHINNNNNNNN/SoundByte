import { smoothStream, stepCountIs, streamText } from 'ai'
import { openai } from '@ai-sdk/openai'
import { changeOf } from '../changeShowTool/changeOf/changeOf.js'
import { changeShowTool } from '../changeShowTool/changeShowTool.js'
import { MOST_SEARCHES } from '../chatPrice/chatPrice.js'
import { chatRules } from '../chatRules/chatRules.js'
import { draftShowTool } from '../draftShowTool/draftShowTool.js'
import { newShowOf } from '../draftShowTool/newShowOf/newShowOf.js'
import { theirTable } from '../theirTable/theirTable.js'
import { withDrafts } from '../withDrafts/withDrafts.js'
import { checkLinks } from './checkLinks/checkLinks.js'
import { firstWord } from './firstWord/firstWord.js'
import { followStream } from './followStream/followStream.js'

// Offline: it reads what OpenAI has saved of the web, and can't open an address itself. Otherwise a web page can tell it
// to open one with the person's shows in it, and they're out without a click. Today's news and prices are in there too.
const SEARCH = { web_search: openai.tools.webSearch({ searchContextSize: 'low', externalWebAccess: false }) }

// The tools it writes shows down with. Neither has anything to execute, so whatever the model writes,
// only a person can make it real.
const PENS = { draftShow: draftShowTool, changeShow: changeShowTool }

// Writes the answer to the last message and passes on the words as they come, or the show it writes down.
// `makePodcast` costs money, so it's only there when they pressed the button for it. Then it's all the model can do.
// Gives back the whole answer and how often it searched, or throws if it broke off halfway.
export async function writeAnswer({
  model, messages, shows, isPro, isFromApp, makePodcast, onWords, onPodcast, onDraft
}) {
  const last = messages.findLast(({ metadata }) => metadata?.draft)
  const earlierAnswers = messages.filter(({ role }) => role === 'assistant').map(({ content }) => content)
  const read = (pen, fields) => (pen === 'changeShow' ? changeOf(fields, shows, last) : newShowOf(fields, shows))

  const ask = (tools, toolChoice = 'auto') => {
    const { fullStream } = streamText({
      model,
      system: chatRules(new Date(), theirTable(shows, { isPro, isFromApp })),
      messages: withDrafts(messages, shows),
      tools,
      toolChoice,
      providerOptions: {
        openai: {
          reasoningEffort: 'low', textVerbosity: 'low', maxToolCalls: MOST_SEARCHES, strictJsonSchema: true,
          parallelToolCalls: false // There's one paper, so one show at a time
        }
      },
      // It searches and answers in one step. The second one is for words after a podcast, or after a show that
      // isn't allowed.
      stopWhen: stepCountIs(2),
      prepareStep: ({ stepNumber }) => (stepNumber > 0 ? { toolChoice: 'none' } : {}),
      // The model sends a few words at a time. This hands them out one by one.
      experimental_transform: smoothStream({ delayInMs: 10, chunking: firstWord }),
      onError: () => {} // Errors also come along in the stream
    })
    return followStream(fullStream, {
      pens: Object.keys(PENS), read, links: checkLinks(earlierAnswers), onWords, onPodcast, onDraft
    })
  }

  let { answer, draft, searches } = makePodcast
    ? await ask({ makePodcast }, { type: 'tool', toolName: 'makePodcast' })
    : await ask({ ...SEARCH, ...PENS })
  // It picked up a pen and wrote nothing, mostly for something it can't do. Without a pen it has to use words.
  if (!answer && !draft) {
    const second = await ask(SEARCH)
    answer = second.answer
    searches += second.searches
  }

  const name = draft?.title ?? shows.find(({ id }) => id === draft?.showId)?.title
  return { content: answer || name, draft, searches }
}
