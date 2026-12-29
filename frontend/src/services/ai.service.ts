import api, { type AxiosError } from './api'
import { readLines } from './readLines/readLines'

// One piece of an answer. First comes its id, then its words, and at the end `done` or what went wrong.
export interface Piece {
  id?: string
  words?: string
  isMakingPodcast?: boolean
  done?: boolean
  audioUrl?: string | null
  error?: string
}

// Asks something, and gives each piece of the answer as soon as it's there
export async function* askAI(conversationId: string, message: string): AsyncGenerator<Piece> {
  const { data } = await api
    .post<ReadableStream<Uint8Array>>(
      '/ai/answer',
      { conversationId, message },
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
