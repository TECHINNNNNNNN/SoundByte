import rateLimit from 'express-rate-limit'
import { inboxKey } from '../../utils/inboxKey/inboxKey.js'

const addressIn = req => req.user?.email ?? req.body?.email

// 5 emails a day to one inbox, whoever asks and from wherever, so nobody can use us to flood
// someone. Each call has its own count, so make one per kind of email. It doesn't look at
// whether the address has an account, because the answer would give that away.
export function limitEmails() {
  return rateLimit({
    windowMs: 24 * 60 * 60 * 1000,
    limit: 5,
    skip: req => typeof addressIn(req) !== 'string' || req.user?.emailVerified === true,
    skipFailedRequests: true,
    keyGenerator: req => inboxKey(addressIn(req)),
    message: { message: 'Too many emails to this address today. Please check your spam folder, or try again tomorrow.' },
    standardHeaders: true,
    legacyHeaders: false
  })
}
