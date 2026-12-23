// Closes payment pages this customer left open, so they can't pay on two of them.
// Stripe refuses to close one that was just paid. That error should stop the new checkout too.
export async function closeCheckouts(stripe, customerId) {
  const { data } = await stripe.checkout.sessions.list({ customer: customerId, status: 'open', limit: 100 })
  for (const { id } of data) await stripe.checkout.sessions.expire(id)
}
