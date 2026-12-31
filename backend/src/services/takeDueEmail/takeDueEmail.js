const FIVE_MINUTES = 5 * 60 * 1000

// Takes the finished episode whose email has waited longest, or null if none has to go out yet. Nobody else
// gets it for five minutes. Our three tries take less than two, unless Resend hangs, and then its key still
// stops a second copy. If the server crashes meanwhile, the next one sends it after those five minutes.
export async function takeDueEmail(db) {
  for (;;) {
    const now = new Date()
    const episode = await db.digestDelivery.findFirst({
      where: { emailAt: { lte: now } },
      orderBy: { emailAt: 'asc' },
      include: { digest: { include: { user: true } } }
    })
    if (!episode) return null

    const takenUntil = new Date(now.getTime() + FIVE_MINUTES)
    const { count } = await db.digestDelivery.updateMany({
      where: { id: episode.id, emailAt: episode.emailAt },
      data: { emailAt: takenUntil }
    })
    const { digest, ...delivery } = episode
    if (count === 1) return { digest, delivery, takenUntil }
  }
}
