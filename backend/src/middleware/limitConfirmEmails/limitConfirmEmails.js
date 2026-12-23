import rateLimit from 'express-rate-limit'

// 5 links per person per 15 minutes. Counted per account, so changing connection doesn't
// help someone who wants to flood an address.
export function limitConfirmEmails() {
  return rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 5,
    keyGenerator: req => req.user.id,
    message: { message: 'Too many emails. Please wait 15 minutes and try again.' },
    standardHeaders: true,
    legacyHeaders: false
  })
}
