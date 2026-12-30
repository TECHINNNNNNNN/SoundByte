import { inboxCode } from '../../utils/inboxCode/inboxCode.js'

// The month of someone who deleted their account and came back, or null. They have to confirm
// their email first, so nobody can sign up with your address and see what you used.
export async function findKeptMonth(db, userId, now) {
  const user = await db.user.findUnique({ where: { id: userId }, select: { email: true, emailVerified: true } })
  if (!user?.emailVerified) return null

  return db.keptMonth.findFirst({
    where: { person: inboxCode(user.email), periodEnd: { gt: now } },
    select: { periodStart: true, periodEnd: true, tokens: true }
  })
}
