import { claimEpisode } from '../claimEpisode/claimEpisode.js'
import { HEAD_START } from '../makeAt/makeAt.js'

// Takes the digest that's due first and may be made now, or null if there's none left.
// Skips anyone in busyUsers and adds the person it takes, so the caller removes them when
// the episode is done. One episode per person at a time keeps their token count right,
// and nobody with many digests holds up everyone else. People who haven't confirmed their
// email get nothing yet, because the address may not be theirs. A digest waits too while
// isBeingMade says so: that's "Make one now", which may be making this very episode.
export async function takeDueDigest(db, busyUsers, isBeingMade = async () => false) {
  const beingMade = []
  for (;;) {
    const now = new Date()
    const digest = await db.digest.findFirst({
      where: {
        id: { notIn: beingMade },
        isActive: true,
        nextGenerationAt: { lte: new Date(now.getTime() + HEAD_START) },
        OR: [{ waitUntil: null }, { waitUntil: { lte: now } }],
        userId: { notIn: [...busyUsers] },
        user: { emailVerified: true }
      },
      orderBy: { nextGenerationAt: 'asc' }
    })
    if (!digest) return null

    // Another worker may have taken this person while the database was answering
    if (busyUsers.has(digest.userId)) continue
    busyUsers.add(digest.userId)

    if (await isBeingMade(digest.id)) {
      beingMade.push(digest.id)
    } else {
      const waitUntil = await claimEpisode(db, digest, now)
      if (waitUntil) return { digest, waitUntil }
    }
    busyUsers.delete(digest.userId)
  }
}
