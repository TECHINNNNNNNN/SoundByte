// The origin has to match one of our own site addresses exactly.
// No origin means it didn't come from another site's page (Stripe, for example).
export function isAllowedOrigin(origin, siteUrls) {
  if (!origin) return true
  return siteUrls.some(url => url.replace(/\/+$/, '') === origin)
}
