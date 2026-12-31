import { closePayment } from '../closePayment/closePayment.js'

// Nothing we make takes this long, so nobody is working on it anymore. An unfinished episode is tried again
// after an hour, and by then they need their tokens back to pay for it.
const FIFTY_FIVE_MINUTES = 55 * 60 * 1000

// Gives back what was paid to a server that crashed before it was done. Returns how many payments that were.
export async function giveBackLost(db, now) {
  const lost = await db.openPayment.findMany({
    where: { createdAt: { lt: new Date(now - FIFTY_FIVE_MINUTES) } }
  })
  for (const payment of lost) await closePayment(db, payment, 0)
  return lost.length
}
