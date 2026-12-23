// The key that signs someone's password reset link. It includes their current password hash,
// so a link stops working as soon as the password changes.
export function resetSecret(user) {
  return `${process.env.JWT_SECRET}:reset:${user.password ?? ''}`
}
