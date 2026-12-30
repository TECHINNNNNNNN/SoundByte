export class NotEnough extends Error {
  constructor() { super('Out of tokens') }
}

export class TooManyFailures extends Error {
  constructor() { super('Too many failures today') }
}

// They deleted the show or the chat while we were working on it
export class ThrownAway extends Error {
  constructor() { super('Thrown away meanwhile') }
}

// People pay before the work starts, like in a shop where you pay before you eat. They get it back if we
// fail, but not for throwing it away meanwhile, or everything would be free for whoever does that in time.
// `take` takes the price and gives back which month it came from, or null if there isn't enough left.
// `change` puts that right afterwards: more tokens, or fewer. `failures` is a dailyCount, because what fails
// is free for them and not for us.
export function payFirst({ take, change, failures }) {
  const open = new Set() // Paid, and still being worked on

  async function close(payment, price) {
    if (!open.delete(payment)) return // The server is stopping, and gave it back already
    if (price === payment.price) return
    await change(payment, price - payment.price)
      .catch(error => console.error("Couldn't change a payment:", error))
  }

  return {
    // If the work turns out to cost something else, it says so with a `price` in its result
    async pay(order, work) {
      if (failures.isFull(order.userId)) throw new TooManyFailures()
      const month = await take(order)
      if (!month) throw new NotEnough()

      const payment = { month, price: order.price }
      open.add(payment)
      try {
        const result = await work()
        await close(payment, result.price ?? order.price)
        return result
      } catch (error) {
        const isOurFault = !(error instanceof ThrownAway)
        if (isOurFault) failures.add(order.userId)
        await close(payment, isOurFault ? 0 : order.price)
        throw error
      }
    },

    // For when the server is told to stop, because nobody finishes this work anymore
    giveBackAll: () => Promise.all([...open].map(payment => close(payment, 0)))
  }
}
