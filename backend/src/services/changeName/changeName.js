// Changes someone's name and nothing else. Returns the updated person, or null if the name
// is empty, too long or not text.
export async function changeName(db, userId, name) {
  if (typeof name !== 'string') return null

  const tidy = name.trim().replace(/\s+/g, ' ')
  if (!tidy || tidy.length > 50) return null

  return db.user.update({
    where: { id: userId },
    data: { name: tidy },
    select: { id: true, email: true, name: true, avatar: true, emailVerified: true }
  })
}
