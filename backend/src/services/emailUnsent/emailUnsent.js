const ONE_DAY = 24 * 60 * 60 * 1000
const HALF_A_MINUTE = 30 * 1000

// Emails the episodes that are finished but never went out, because an update or a crash
// stopped the server first. Resend remembers for a day what it already sent, so within
// that day nobody can get one twice. The very newest may be on their way right now, so
// they're left alone, and emailDue sends the ones with an emailAt.
// Returns a result for each, in the form failureAlert reads.
export async function emailUnsent(db, sendEpisode, now) {
  const unsent = await db.digestDelivery.findMany({
    where: {
      delivered: false,
      emailAt: null,
      createdAt: { gt: new Date(now - ONE_DAY), lt: new Date(now - HALF_A_MINUTE) },
      digest: { isActive: true }
    },
    include: { digest: { include: { user: true } } },
    orderBy: { createdAt: 'asc' }
  })

  const results = []
  for (const { digest, ...delivery } of unsent) {
    results.push({ success: true, userId: digest.userId, emailError: await sendEpisode(digest, delivery) })
  }
  return results
}
