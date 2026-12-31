const ONE_HOUR = 60 * 60 * 1000

// Call this before making an episode. It keeps everyone else away from it for an hour, so no other check
// picks up the same one. If this server crashes, that's when it's tried again.
// Returns until when, or null if another check got there first.
export async function claimEpisode(db, digest, now) {
  const waitUntil = new Date(now.getTime() + ONE_HOUR)
  const { count } = await db.digest.updateMany({
    where: { id: digest.id, isActive: true, nextGenerationAt: digest.nextGenerationAt, waitUntil: digest.waitUntil },
    data: { waitUntil }
  })
  return count === 1 ? waitUntil : null
}
