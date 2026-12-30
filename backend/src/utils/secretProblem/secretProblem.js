// Says what's wrong with the secret we sign logins with, or null if it's fine. Every token we sign shows
// a bit of proof, so someone could try billions of short secrets at home until one fits.
export function secretProblem(secret) {
  if (!secret) return 'JWT_SECRET is not set'
  if (secret.length < 32) return 'JWT_SECRET is too short, it needs at least 32 random characters'
  return null
}
