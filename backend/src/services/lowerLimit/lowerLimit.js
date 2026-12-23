// Someone who stops paying gets a smaller limit for the rest of the month. What they've used
// stays counted and their digests stay on, so nothing is lost when they pay again.
export async function lowerLimit(db, userId, limit, now) {
  await db.usage.updateMany({
    where: { userId, periodEnd: { gt: now }, tokenLimit: { gt: limit } },
    data: { tokenLimit: limit }
  })
}
