import { rateLimit } from 'express-rate-limit'
import { visitorKey } from '../../utils/visitorKey/visitorKey.js'

// 100 logins per 15 minutes from one connection, right or wrong. Checking a password is slow on purpose,
// so someone with one real account could keep the server busy with nothing but that.
export function limitAllLogins(counts) {
  return rateLimit({
    ...counts,
    windowMs: 15 * 60 * 1000,
    limit: 100,
    keyGenerator: visitorKey,
    message: { message: 'Too many logins from here. Please wait 15 minutes and try again.' },
    standardHeaders: true,
    legacyHeaders: false
  })
}
