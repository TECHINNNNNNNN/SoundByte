// Only the one script of Google Analytics, and the place it reports to
const GOOGLE = { script: 'https://www.googletagmanager.com/gtag/js', visits: 'https://*.google-analytics.com' }

// What the browser may load on our pages, known as a Content Security Policy.
// If someone ever gets their own script onto a page, the browser refuses to run it.
export function contentRules(apiUrl: string, countsWithGoogle = false) {
  return [
    "default-src 'self'",
    ...(countsWithGoogle ? [`script-src 'self' ${GOOGLE.script}`] : []),
    "img-src 'self' data:",
    // Episodes live in our file storage, and its address is only known to the server
    "media-src 'self' https:",
    // The slash at the end means everything below this address
    `connect-src 'self' ${apiUrl}/${countsWithGoogle ? ` ${GOOGLE.visits}` : ''}`,
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'self'",
  ].join('; ')
}
