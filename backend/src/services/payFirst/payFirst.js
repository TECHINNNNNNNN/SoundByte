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
// `take` takes the price and gives back the payment, or null if there isn't enough left. `close` finishes it
// with what it really cost. `failures` is a dailyCount, because what fails is free for them and not for us.
export function payFirst({ take, close, failures }) {
  const open = new Set() // Paid, and still being worked on

  async function finish(payment, price) {
    if (!open.delete(payment)) return // The server is stopping, and gave it back already
    await close(payment, price)
      .catch(error => console.error("Couldn't close a payment, so giveBackLost will give it back:", error))
  }

  return {
    // If the work turns out to cost something else, it says so with a `price` in its result
    async pay(order, work) {
      if (await failures.isFull(order.userId)) throw new TooManyFailures()
      const payment = await take(order)
      if (!payment) throw new NotEnough()

      open.add(payment)
      try {
        const result = await work()
        await finish(payment, result.price ?? order.price)
        return result
      } catch (error) {
        const isOurFault = !(error instanceof ThrownAway)
        await finish(payment, isOurFault ? 0 : order.price)
        if (isOurFault) await failures.add(order.userId)
        throw error
      }
    },

    // For when the server is told to stop, because nobody finishes this work anymore
    giveBackAll: () => Promise.all([...open].map(payment => finish(payment, 0)))
  }
}
