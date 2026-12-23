import { firstEpisode } from '../firstEpisode/firstEpisode.js'

// A "right away" digest has no date until its owner confirms their email.
// This starts those digests, as if they were created just now.
export async function startWaitingDigests(db, userId, now) {
  const waiting = await db.digest.findMany({ where: { userId, nextGenerationAt: null } })

  for (const { id, timezone } of waiting) {
    // Checked again, in case the link was clicked twice
    await db.digest.updateMany({
      where: { id, nextGenerationAt: null },
      data: firstEpisode({ rightAway: true, timezone }, now)
    })
  }
}
