import { firstEpisode } from '../firstEpisode/firstEpisode.js'

// A "right away" digest has no date until its owner confirms their email.
// This starts the digests of everyone who has, as if they were created just now.
export async function startWaitingDigests(db, now) {
  const waiting = await db.digest.findMany({
    where: { nextGenerationAt: null, user: { emailVerified: true } }
  })

  for (const { id, timezone } of waiting) {
    // Checked again, in case two of these run at once
    await db.digest.updateMany({
      where: { id, nextGenerationAt: null },
      data: firstEpisode({ rightAway: true, timezone }, now)
    })
  }
}
