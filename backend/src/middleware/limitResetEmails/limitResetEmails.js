import { rateLimit } from 'express-rate-limit'
import { visitorKey } from '../../utils/visitorKey/visitorKey.js'

// 5 reset emails per 15 minutes from one connection, so nobody can use us to spam people.
export function limitResetEmails(counts) {
  return rateLimit({
    ...counts,
    windowMs: 15 * 60 * 1000,
    limit: 5,
    keyGenerator: visitorKey,
    message: { message: 'Too many reset emails. Please wait 15 minutes and try again.' },
    standardHeaders: true,
    legacyHeaders: false
  })
}
