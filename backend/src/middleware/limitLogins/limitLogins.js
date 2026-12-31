import { rateLimit } from 'express-rate-limit'
import { visitorKey } from '../../utils/visitorKey/visitorKey.js'

// 10 wrong passwords per 15 minutes from one connection. Logins that work don't count.
export function limitLogins(counts) {
  return rateLimit({
    ...counts,
    windowMs: 15 * 60 * 1000,
    limit: 10,
    skipSuccessfulRequests: true,
    requestWasSuccessful: (_req, res) => res.statusCode !== 401,
    keyGenerator: visitorKey,
    message: { message: 'Too many wrong passwords. Please wait 15 minutes and try again.' },
    standardHeaders: true,
    legacyHeaders: false
  })
}
