import { closeCheckout } from '../closeCheckout/closeCheckout.js'

// The time is in whole seconds, so two pages can have the same one. Then the id decides, so every tab picks the same page.
const byAge = (a, b) => a.created - b.created || (a.id < b.id ? -1 : 1)

// Closes all payment pages this customer has open except the newest, and gives that one back.
// With one page there's only one place to pay, however many tabs they have.
export async function keepNewestCheckout(stripe, customerId) {
  const { data } = await stripe.checkout.sessions.list({ customer: customerId, status: 'open', limit: 100 })
  const pages = data.toSorted(byAge)
  const newest = pages.pop()
  for (const { id } of pages) await closeCheckout(stripe, id)
  return newest
}
