// Tells whether an episode should be here by now but hasn't started yet, because others are ahead of it.
// Not while it waits for another try: the dashboard says when that is.
export function isWaiting({ isActive, nextGenerationAt, waitUntil }, { emailVerified }, now) {
  return isActive && emailVerified && nextGenerationAt !== null && nextGenerationAt <= now && !(waitUntil > now)
}
