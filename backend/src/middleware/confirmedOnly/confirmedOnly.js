// Goes after authenticateToken. Answers cost us money, so they're only for people whose email is really theirs.
// Otherwise someone could make a hundred accounts with made-up addresses.
export function confirmedOnly(req, res, next) {
  if (req.user.emailVerified) return next()
  res.status(403).json({ error: 'Please confirm your email first. The link is in your inbox.' })
}
