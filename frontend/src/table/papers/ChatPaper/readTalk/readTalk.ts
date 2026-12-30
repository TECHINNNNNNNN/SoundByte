import type { Message } from '../../../../services/conversation.service'
import type { Draft, ShowChange } from '../../../../services/digest.service'
import type { Coming } from '../../../useTalk/followAnswer/followAnswer'

export type SaidMessage = Pick<Message, 'id' | 'role' | 'content' | 'audioUrl'>

interface Read {
  said: SaidMessage[]
  /** What it wrote down: a new show, or a change to one. While it's rewriting, the rest stays as it was. */
  draft?: Partial<Draft> | ShowChange
  /** The same new show before the last correction. */
  before?: Draft
}

const isNew = (draft?: Partial<Draft> | ShowChange): draft is Draft => Boolean(draft && !('showId' in draft))

// "And one about chess" is another show, not a correction, and then both of these are different
const isSame = (one: Partial<Draft>, other: Partial<Draft>) =>
  one.title === other.title || one.searchQuery === other.searchQuery

// Splits a chat into what was said and the show that came out of it. The sentences that made the show aren't
// repeated: the paper itself shows them, with what changed crossed out.
export function readTalk(messages: Message[], coming?: Coming): Read {
  const drafts = messages.flatMap(({ metadata }) => metadata?.draft ?? [])
  const [previous, written] = [drafts.at(-2), drafts.at(-1)]

  // Until it starts, nobody knows if the next answer is a change to the show or something else
  const isRewriting = Boolean(coming && (coming.draft || (written && !coming.content)))
  const madeTheShow = ({ role, metadata }: Message, i: number) =>
    metadata?.draft ||
    (role === 'user' && (i === messages.length - 1 ? isRewriting : messages[i + 1].metadata?.draft))

  const said: SaidMessage[] = messages.filter((message, i) => message.id !== coming?.id && !madeTheShow(message, i))
  if (coming?.content && !coming.draft) said.push({ ...coming, role: 'assistant' })

  const draft = coming?.draft
  if (!draft) {
    const isCorrected = isNew(previous) && isNew(written) && isSame(previous, written)
    return { said, draft: written, before: isCorrected ? previous : undefined }
  }
  if (!isNew(draft) || !isNew(written)) return { said, draft }

  // With another name, only what it's about tells if this is still the same show
  if (draft.title !== written.title && draft.searchQuery === undefined) return { said, draft: written }
  if (!isSame(draft, written)) return { said, draft }
  return { said, draft: { ...written, ...draft }, before: written }
}
