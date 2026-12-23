const add = (digests, key) => digests.reduce((sum, digest) => sum + digest[key], 0)

// Whether a new or changed digest fits someone's tokens. Null if it does, otherwise what it
// needs and what there is. A whole month has to fit the plan, and the episodes still to
// come have to fit in what's left now. Making a digest cheaper is always fine.
export function tokensShort({ before, after, others, used, limit }) {
  const plan = limit - add(others, 'month')
  if (after.month > before.month && after.month > plan) {
    return { wholeMonth: true, needed: after.month, available: Math.max(0, plan) }
  }

  const now = limit - used - add(others, 'left')
  if (after.left > before.left && after.left > now) {
    return { wholeMonth: false, needed: after.left, available: Math.max(0, now) }
  }
  return null
}
