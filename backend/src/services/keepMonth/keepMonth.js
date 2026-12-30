import { inboxCode } from '../../utils/inboxCode/inboxCode.js'

// Remembers what someone used this month when they delete their account. Otherwise they could come back
// with the same email and get a new month for free, again and again.
export async function keepMonth(db, userId, now) {
  const { email, emailVerified, subscription, usages: [month] } = await db.user.findUnique({
    where: { id: userId },
    select: {
      email: true,
      emailVerified: true,
      subscription: { select: { status: true } },
      usages: { where: { periodEnd: { gt: now } }, orderBy: { periodStart: 'desc' }, take: 1 }
    }
  })

  // Not a paid month, because everyone gets a new free one when their plan ends.
  // And not for an email they never confirmed, because it may be someone else's.
  if (!month?.tokens || !emailVerified || subscription?.status === 'active') return

  const person = inboxCode(email)
  const { periodStart, periodEnd, tokens } = month
  await db.keptMonth.createMany({ data: [{ person, periodStart, periodEnd, tokens }], skipDuplicates: true })

  // One inbox can have had several accounts. The one that used the most counts, until its month is over.
  await db.keptMonth.updateMany({
    where: { person, OR: [{ tokens: { lt: tokens } }, { periodEnd: { lte: now } }] },
    data: { periodStart, periodEnd, tokens }
  })
}
