import { startWaitingDigests } from '../startWaitingDigests/startWaitingDigests.js'

// Call this once Google or GitHub has confirmed the email belongs to this person.
// If nobody had proved that before, someone else may have made the account, so every
// other way into it is removed. Reset the alarm afterwards, because digests may start.
export async function claimAccount(db, user) {
  if (user.emailVerified) return user

  await startWaitingDigests(db, user.id, new Date())

  const where = { userId: user.id }
  const results = await db.$transaction([
    db.session.deleteMany({ where }),
    db.authCode.deleteMany({ where }),
    db.account.deleteMany({ where }),
    db.user.update({ where: { id: user.id }, data: { emailVerified: true, password: null } })
  ])
  return results.at(-1)
}
