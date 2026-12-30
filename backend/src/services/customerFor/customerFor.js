// Someone can still be in our database while Stripe has deleted them, or never knew them
async function isAtStripe(stripe, customerId) {
  try {
    const customer = await stripe.customers.retrieve(customerId)
    return !customer.deleted
  } catch (error) {
    if (error.code === 'resource_missing') return false
    throw error
  }
}

// The person's customer number at Stripe. They get one the first time they want to pay.
export async function customerFor(db, stripe, { userId, email }) {
  const find = () => db.user.findUnique({ where: { id: userId }, select: { stripeCustomerId: true } })

  const before = (await find())?.stripeCustomerId ?? null
  if (before && await isAtStripe(stripe, before)) return before

  const { id } = await stripe.customers.create({ email, metadata: { userId } })
  // Two tabs can get here at the same moment. Only the first one still finds the old number, so only that one is saved.
  const { count } = await db.user.updateMany({
    where: { id: userId, stripeCustomerId: before },
    data: { stripeCustomerId: id }
  })
  if (count === 1) return id

  await stripe.customers.del(id)
  const user = await find()
  if (!user) throw new Error('They deleted their account meanwhile')
  return user.stripeCustomerId
}
