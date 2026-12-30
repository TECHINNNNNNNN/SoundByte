// What the browser may load on our pages, known as a Content Security Policy.
// If someone ever gets their own script onto a page, the browser refuses to run it.
export function contentRules(apiUrl: string) {
  return [
    "default-src 'self'",
    "img-src 'self' data:",
    // Episodes live in our file storage, and its address is only known to the server
    "media-src 'self' https:",
    // The slash at the end means everything below this address
    `connect-src 'self' ${apiUrl}/`,
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'self'",
  ].join('; ')
}
