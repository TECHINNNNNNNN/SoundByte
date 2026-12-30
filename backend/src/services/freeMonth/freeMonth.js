import { inboxCode } from '../../utils/inboxCode/inboxCode.js'
import { thirtyDays } from '../../utils/thirtyDays/thirtyDays.js'

// The free month belongs to an inbox and not to an account. So a second account, or deleting one and
// coming back, goes on with the same month.
// Before they confirm their email it looks like a new month without a `key`, and nothing can be spent from it.
// Otherwise anyone could sign up with your address, see what you used, and use up the rest.
export async function freeMonth(db, userId, now) {
  const { email, emailVerified } = await db.user.findUnique({
    where: { id: userId },
    select: { email: true, emailVerified: true }
  })
  const fresh = { ...thirtyDays(now), tokens: 0 }
  if (!emailVerified) return fresh

  const person = inboxCode(email)
  const saved = await db.freeMonth.findUnique({ where: { person } })
  const { periodStart, periodEnd, tokens } = saved?.periodEnd > now ? saved : fresh
  return { table: 'freeMonth', key: { person, periodStart }, periodStart, periodEnd, tokens }
}
