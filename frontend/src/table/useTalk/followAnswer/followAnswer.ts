import type { Piece } from '../../../services/ai.service'
import type { Message } from '../../../services/conversation.service'
import type { Draft, ShowChange } from '../../../services/digest.service'

export type Answer = Pick<Message, 'id' | 'content' | 'audioUrl' | 'metadata'>

/** An answer that's still being written. */
export interface Coming extends Omit<Answer, 'metadata'> {
  draft?: Partial<Draft> | ShowChange
  isMakingPodcast: boolean
  isCutOff: boolean
}

export class NoAnswer extends Error {}

const TRIES = 40 // Two minutes, enough for a podcast
const PAUSE = 3000

// Follows an answer while it's being written, and gives back the whole one.
// If the connection drops, the server still finishes and saves it, so then this waits until `findSaved` has it.
export async function followAnswer(
  pieces: AsyncIterable<Piece>,
  findSaved: (id: string) => Promise<Answer | undefined>,
  onChange: (coming: Coming) => void,
  pause = PAUSE,
): Promise<Answer> {
  let coming: Coming = { id: '', content: '', isMakingPodcast: false, isCutOff: false }
  const change = (what: Partial<Coming>) => onChange((coming = { ...coming, ...what }))
  change({})

  try {
    for await (const { id, words, draft, isMakingPodcast, done, audioUrl, error } of pieces) {
      if (error) throw new NoAnswer(error)
      if (done) {
        return {
          id: coming.id,
          content: coming.content,
          audioUrl: audioUrl ?? undefined,
          ...(coming.draft && { metadata: { draft: coming.draft as Draft | ShowChange } }), // The server only says it's done when it's whole
        }
      }
      if (id) change({ id })
      if (draft) change({ draft })
      if (isMakingPodcast) change({ isMakingPodcast })
      if (words) change({ content: coming.content + words, isMakingPodcast: false })
    }
  } catch (error) {
    if (error instanceof NoAnswer || !coming.id) throw error // Without an id the server never started
  }

  change({ isCutOff: true })
  for (let i = 0; i < TRIES; i++) {
    await new Promise((resolve) => setTimeout(resolve, pause))
    const saved = await findSaved(coming.id).catch(() => undefined) // Still no connection
    if (saved) return saved
  }
  throw new NoAnswer('The connection dropped. Reload the page to see if the answer is there.')
}
