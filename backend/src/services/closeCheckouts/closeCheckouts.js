import { closeCheckout } from '../closeCheckout/closeCheckout.js'

// Closes all payment pages this customer left open, for when they shouldn't pay at all
export async function closeCheckouts(stripe, customerId) {
  const { data } = await stripe.checkout.sessions.list({ customer: customerId, status: 'open', limit: 100 })
  for (const { id } of data) await closeCheckout(stripe, id)
}
