import type { Digest, DigestDelivery } from '../../services/digest.service'
import type { Track } from '../usePlayer/usePlayer'

type Show = Pick<Digest, 'id' | 'title'>
type Episode = Pick<DigestDelivery, 'id' | 'audioUrl'>

export const trackOf = (show: Show, { id, audioUrl }: Episode): Track => ({
  id,
  from: show.id,
  name: show.title,
  src: audioUrl,
})

// The newest episode of all shows. The server only sends the last one of each.
export function newestOf(shows: (Show & Pick<Digest, 'deliveries'>)[]): Track | null {
  const [newest] = shows
    .flatMap((show) => (show.deliveries ?? []).slice(0, 1).map((episode) => ({ show, episode })))
    .sort((a, b) => b.episode.createdAt.localeCompare(a.episode.createdAt))
  return newest ? trackOf(newest.show, newest.episode) : null
}
