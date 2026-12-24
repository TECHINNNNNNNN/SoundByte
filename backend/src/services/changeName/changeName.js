import { tidyName } from '../../utils/tidyName/tidyName.js'

// Changes someone's name and nothing else. Returns the updated person, or null if the name
// isn't allowed.
export async function changeName(db, userId, name) {
  const tidy = tidyName(name)
  if (!tidy) return null

  return db.user.update({
    where: { id: userId },
    data: { name: tidy },
    select: { id: true, email: true, name: true, avatar: true, emailVerified: true }
  })
}
