// Takes a price out of someone's month, and says whether there was enough left. `usage` comes from getUsage.
// Looking and taking is one step for the database, so ten orders at the same moment can't spend the same tokens.
// `setAside` is what we already kept for exactly this, and that part is always theirs to use.
export async function takePayment(db, { usage, price, setAside = 0 }) {
  const { id, userId, periodStart, periodEnd, tokens, tokenLimit, extraTokens, allocatedTokens } = usage

  // A new month isn't in the database until something is spent. It starts at 0, except for someone who came back.
  if (!id) {
    await db.usage.createMany({
      data: [{ userId, periodStart, periodEnd, tokens, tokenLimit, extraTokens }],
      skipDuplicates: true
    })
  }

  const keptForOthers = allocatedTokens - Math.min(price, setAside)
  const enough = { tokens: { lte: tokenLimit + extraTokens - keptForOthers - price } }
  const { count } = await db.usage.updateMany({
    where: { userId, periodStart, ...(setAside < price && enough) },
    data: { tokens: { increment: price } }
  })
  return count === 1
}
