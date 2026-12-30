// Closes one payment page, so nobody can pay there anymore. It's fine if another tab closed it first.
// Stripe also refuses when it was just paid. That error goes on, because then they don't need another page.
export async function closeCheckout(stripe, id) {
  try {
    await stripe.checkout.sessions.expire(id)
  } catch (error) {
    const { status } = await stripe.checkout.sessions.retrieve(id)
    if (status !== 'expired') throw error
  }
}
