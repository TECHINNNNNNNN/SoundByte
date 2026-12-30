// Erases someone's account for good. If a step fails, the account is still there and they
// can try again. That's why it goes last: only our database knows their plan and their files.
export async function deleteAccount(db, { deleteCustomer, deleteAudio }, userId) {
  const { stripeCustomerId } = await db.user.findUnique({
    where: { id: userId },
    select: { stripeCustomerId: true }
  })
  if (stripeCustomerId) await deleteCustomer(stripeCustomerId)

  const episodes = await db.digestDelivery.findMany({
    where: { digest: { userId } },
    select: { audioUrl: true }
  })
  const messages = await db.message.findMany({
    where: { conversation: { userId }, audioUrl: { not: null } },
    select: { audioUrl: true }
  })
  await deleteAudio([...episodes, ...messages].map(({ audioUrl }) => audioUrl))

  // Everything else they have goes with the account. Login codes aren't linked to it.
  // If another tab just opened the payment page, they have a new customer number, and the account has to stay:
  // otherwise they could still pay there for an account that's gone.
  const [, { count }] = await db.$transaction([
    db.authCode.deleteMany({ where: { userId } }),
    db.user.deleteMany({ where: { id: userId, stripeCustomerId } })
  ])
  if (count === 0) throw new Error('They opened the payment page meanwhile')
}
