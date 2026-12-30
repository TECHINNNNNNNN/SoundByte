// Once a free month is over, there's no reason to remember that inbox any longer
export async function forgetOldMonths(db, now) {
  await db.freeMonth.deleteMany({ where: { periodEnd: { lte: now } } })
}
