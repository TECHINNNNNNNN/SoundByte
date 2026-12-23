// The key that signs the link that confirms someone's email. It includes the address, so a
// link only ever confirms the one it was sent to, and it can't be used to log in.
export function confirmSecret(user) {
  return `${process.env.JWT_SECRET}:confirm:${user.email}`
}
