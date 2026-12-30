// The server only sends data, never pages. So a browser may not show an answer as a page,
// put it in a frame, guess what kind of file it is, or keep a copy.
export function safetyHeaders(_req, res, next) {
  res.set({
    'Cache-Control': 'no-store',
    'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'",
    'Referrer-Policy': 'no-referrer',
    'Strict-Transport-Security': 'max-age=63072000; includeSubDomains',
    'X-Content-Type-Options': 'nosniff'
  })
  next()
}
