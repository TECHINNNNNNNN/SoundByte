import { nextEpisodeAt } from '../nextEpisodeAt/nextEpisodeAt.js'

// Plans the next episode once this one is made. Making it takes about a minute, and if
// someone changed the schedule meanwhile, their new date stays.
export function planNextEpisode(db, digest, now) {
  return db.digest.updateMany({
    where: { id: digest.id, nextGenerationAt: digest.nextGenerationAt },
    data: { nextGenerationAt: nextEpisodeAt(digest, now) }
  })
}
