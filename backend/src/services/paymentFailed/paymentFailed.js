// Whether someone still has a plan but their last payment didn't go through
export async function paymentFailed(db, userId) {
  const subscription = await db.subscription.findUnique({
    where: { userId },
    select: { status: true }
  })
  return ['past_due', 'unpaid'].includes(subscription?.status)
}
