import { isDue } from '../isDue/isDue.js'

// Where to count from when a show gets a new day or comes more often or less. Usually that's now. But an
// episode that's made already, or being made, still has to arrive, and then a second one could come at the
// same moment. So count from that one.
export async function planFrom(db, digest, { isBeingMade, now }) {
  if (isBeingMade && isDue(digest, now)) return new Date(Math.max(now, digest.nextGenerationAt))

  const ready = await db.digestDelivery.findFirst({
    where: { digestId: digest.id, emailAt: { gt: now } },
    orderBy: { emailAt: 'desc' },
    select: { emailAt: true }
  })
  return ready?.emailAt ?? now
}
