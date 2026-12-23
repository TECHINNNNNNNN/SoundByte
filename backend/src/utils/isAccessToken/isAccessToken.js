const FIFTEEN_MINUTES = 15 * 60

// Both of our tokens look alike, but only the refresh token lasts longer than 15 minutes.
// It can be cancelled, so it must go through /refresh, where we check that it wasn't.
export function isAccessToken({ iat, exp }) {
  return exp - iat <= FIFTEEN_MINUTES
}
