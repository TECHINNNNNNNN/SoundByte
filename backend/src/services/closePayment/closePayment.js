// Erases the note of a payment, and changes what it took into what it really cost. 0 gives everything back.
// `payment` is the note that takePayment wrote.
// Only whoever erases the note changes the tokens, so nobody can get them back twice.
export async function closePayment(db, { id, userId, person, periodStart, tokens }, price) {
  await db.$transaction(async tx => {
    const { count } = await tx.openPayment.deleteMany({ where: { id } })
    if (count === 0 || price === tokens) return

    const data = { tokens: { increment: price - tokens } }
    if (person) await tx.freeMonth.updateMany({ where: { person, periodStart }, data })
    else await tx.usage.updateMany({ where: { userId, periodStart }, data })
  })
}
