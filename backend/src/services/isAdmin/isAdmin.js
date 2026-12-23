// Nothing on the website can change a role. It's only ever set by hand in the database.
export async function isAdmin(db, userId) {
  const user = await db.user.findUnique({ where: { id: userId }, select: { role: true } })
  return user?.role === 'admin'
}
