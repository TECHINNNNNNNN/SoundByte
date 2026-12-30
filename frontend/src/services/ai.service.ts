import api, { type AxiosError } from './api'
import type { Draft, ShowChange } from './digest.service'
import { readLines } from './readLines/readLines'

// One piece of an answer. First comes its id, then its words, and at the end `done` or what went wrong.
export interface Piece {
  id?: string
  words?: string
  draft?: Partial<Draft> | ShowChange // Instead of words: what it's writing down, with the fields so far
  isMakingPodcast?: boolean
  done?: boolean
  audioUrl?: string | null
  error?: string
}

// Asks something, and gives each piece of the answer as soon as it's there. A podcast costs money, so the server
// only makes one with `wantsPodcast`, never because of what the message says.
export async function* askAI(conversationId: string, message: string, wantsPodcast: boolean): AsyncGenerator<Piece> {
  const { data } = await api
    .post<ReadableStream<Uint8Array>>(
      '/ai/answer',
      { conversationId, message, wantsPodcast },
      { adapter: 'fetch', responseType: 'stream', timeout: 0 },
    )
    .catch(async (error: AxiosError) => {
      // Then what went wrong comes as a stream too
      const said = error.response?.data as unknown
      if (error.response && said instanceof ReadableStream) {
        error.response.data = await new Response(said).json().catch(() => ({}))
      }
      throw error
    })
  yield* readLines<Piece>(data)
}
