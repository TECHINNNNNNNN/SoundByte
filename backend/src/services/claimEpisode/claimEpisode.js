const ONE_HOUR = 60 * 60 * 1000

// Call this before making an episode. It moves the digest one hour ahead, so no other
// check picks up the same episode. If making it fails, that's when it's tried again.
// Returns the new time, or null if another check got there first.
export async function claimEpisode(db, digest, now) {
  const retryAt = new Date(now.getTime() + ONE_HOUR)
  const { count } = await db.digest.updateMany({
    where: { id: digest.id, isActive: true, nextGenerationAt: digest.nextGenerationAt },
    data: { nextGenerationAt: retryAt }
  })
  return count === 1 ? retryAt : null
}
