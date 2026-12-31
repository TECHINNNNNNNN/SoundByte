import { rateLimit } from 'express-rate-limit'
import { inboxKey } from '../../utils/inboxKey/inboxKey.js'

const addressIn = req => req.user?.email ?? req.body?.email

// 5 confirm emails a day to one inbox, whoever asks and from wherever, so nobody can use us to
// flood someone. Goes after a check that it's a real address.
export function limitEmails(counts) {
  return rateLimit({
    ...counts,
    windowMs: 24 * 60 * 60 * 1000,
    limit: 5,
    skip: req => req.user?.emailVerified === true,
    skipFailedRequests: true,
    keyGenerator: req => inboxKey(addressIn(req)),
    message: { message: 'Too many emails today. Please look in spam, or try again tomorrow.' },
    standardHeaders: true,
    legacyHeaders: false
  })
}
