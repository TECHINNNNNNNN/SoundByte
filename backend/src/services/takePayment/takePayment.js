import { ceiling } from '../ceiling/ceiling.js'
import { forgetOldMonths } from '../forgetOldMonths/forgetOldMonths.js'

// Takes a price out of someone's month, and says whether there was enough left. `usage` comes from getUsage.
// Looking and taking is one step for the database, so ten orders at the same moment can't spend the same tokens,
// and neither can ten accounts that share a month.
export async function takePayment(db, { usage, price, setAside }, now) {
  const { table, key, periodEnd } = usage
  if (!key) return false // They still have to confirm their email

  // A new month isn't in the database until something is spent. An inbox only has room for one.
  if (usage.tokens === 0) {
    if (table === 'freeMonth') await forgetOldMonths(db, now)
    await db[table].createMany({ data: [{ ...key, periodEnd, tokens: 0 }], skipDuplicates: true })
  }

  const { count } = await db[table].updateMany({
    where: { ...key, tokens: { lte: ceiling(usage, price, setAside) } },
    data: { tokens: { increment: price } }
  })
  return count === 1
}
