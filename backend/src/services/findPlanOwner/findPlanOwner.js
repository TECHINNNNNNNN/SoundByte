// Plans bought on our site carry the person's id. Ones made by hand in Stripe don't,
// so for those we look for the person with that Stripe customer number.
export async function findPlanOwner(db, plan) {
  if (plan.metadata?.userId) return plan.metadata.userId
  const user = await db.user.findUnique({
    where: { stripeCustomerId: plan.customer },
    select: { id: true }
  })
  return user?.id ?? null
}
