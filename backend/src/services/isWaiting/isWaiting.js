// Tells whether a digest's episode is due but hasn't started yet. That's usually a second
// or two, and longer when others are ahead of it.
export function isWaiting({ isActive, nextGenerationAt }, { emailVerified }, now) {
  return isActive && emailVerified && nextGenerationAt !== null && nextGenerationAt <= now
}
