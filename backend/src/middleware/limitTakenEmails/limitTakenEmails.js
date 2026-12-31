import { rateLimit } from 'express-rate-limit'
import { visitorKey } from '../../utils/visitorKey/visitorKey.js'

// 20 "This email already has an account" answers (409) per 15 minutes from one connection, so nobody can use
// the sign-up page to check a long list of emails. Other answers only count until they're sent.
// Keep it at least as high as limitSignUps, or a class signing up together gets blocked.
export function limitTakenEmails(counts) {
  return rateLimit({
    ...counts,
    windowMs: 15 * 60 * 1000,
    limit: 20,
    skipSuccessfulRequests: true,
    requestWasSuccessful: (_req, res) => res.statusCode !== 409,
    keyGenerator: visitorKey,
    message: { message: 'Too many tries. Please wait 15 minutes and try again.' },
    standardHeaders: true,
    legacyHeaders: false
  })
}
