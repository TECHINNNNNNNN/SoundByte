// Cancels these refresh tokens. They come from outside, so skip anything that isn't text:
// Prisma would read an object as a filter, and one request could log everybody out.
export async function cancelSessions(db, refreshTokens) {
  const tokens = refreshTokens.filter(token => typeof token === 'string')
  await db.session.deleteMany({ where: { sessionToken: { in: tokens } } })
}
