import { rateLimit } from 'express-rate-limit'
import { visitorKey } from '../../utils/visitorKey/visitorKey.js'

// 20 new accounts per 15 minutes from one connection, because each one sends an email to an
// address nobody has checked yet. A school or office can share one connection, so it's not lower.
export function limitSignUps(counts) {
  return rateLimit({
    ...counts,
    windowMs: 15 * 60 * 1000,
    limit: 20,
    skipFailedRequests: true,
    keyGenerator: visitorKey,
    message: { message: 'Too many new accounts from here. Please wait 15 minutes and try again.' },
    standardHeaders: true,
    legacyHeaders: false
  })
}
