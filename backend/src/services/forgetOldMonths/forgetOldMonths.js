// Once a kept month is over, there's no reason to remember that person any longer
export async function forgetOldMonths(db, now) {
  await db.keptMonth.deleteMany({ where: { periodEnd: { lte: now } } })
}
