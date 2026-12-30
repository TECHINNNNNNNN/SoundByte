const MOST_BYTES = 72 // bcrypt silently ignores the rest, so two long passwords could count as the same one

// Says what's wrong with a new password, or null if it's fine
export function passwordProblem(password) {
  if (password.length < 8) return 'Password must be at least 8 characters long'
  if (Buffer.byteLength(password) > MOST_BYTES) return 'That password is too long. Please use a shorter one.'
  return null
}
