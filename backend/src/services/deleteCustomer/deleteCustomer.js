import { closeCheckouts } from '../closeCheckouts/closeCheckouts.js'

// Ends every plan someone has, then removes them from Stripe so they can't be charged again.
// Stripe only promises to end active plans by itself, so unpaid ones are ended here too.
export async function deleteCustomer(stripe, customerId) {
  const customer = await stripe.customers.retrieve(customerId).catch(error => {
    if (error.code === 'resource_missing') return { deleted: true }
    throw error
  })
  if (customer.deleted) return

  await closeCheckouts(stripe, customerId)

  const { data } = await stripe.subscriptions.list({ customer: customerId, limit: 100 })
  for (const { id, status } of data) {
    if (status !== 'incomplete_expired') await stripe.subscriptions.cancel(id)
  }

  await stripe.customers.del(customerId)
}
