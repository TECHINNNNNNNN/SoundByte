// Call this once Google, GitHub or a reset link has shown that the email belongs to this person.
// If nobody had shown that before, someone else may have made the account and waited for them. So every
// other way into it is removed, and its shows are paused: they'd go to this person's inbox from now on.
export async function claimAccount(db, user) {
  if (user.emailVerified) return user

  const where = { userId: user.id }
  const results = await db.$transaction([
    db.session.deleteMany({ where }),
    db.account.deleteMany({ where }),
    db.digest.updateMany({ where, data: { isActive: false } }),
    db.user.update({ where: { id: user.id }, data: { emailVerified: true, password: null } })
  ])
  return results.at(-1)
}
