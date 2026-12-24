// What to tell someone when a Google or GitHub login didn't work
export function loginProblem(reason: string): string {
  if (reason === 'canceled') return 'Login canceled. You can try again any time.'
  if (reason === 'no-email') return "That account doesn't have a confirmed email address. Confirm it there first, or log in another way."
  return "We couldn't log you in. Please try again."
}
