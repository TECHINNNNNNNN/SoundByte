import rateLimit, { ipKeyGenerator } from 'express-rate-limit'

// 10 wrong passwords per 15 minutes from one connection. Logins that work don't count.
export function limitLogins() {
  return rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    skipSuccessfulRequests: true,
    requestWasSuccessful: (_req, res) => res.statusCode !== 401,
    // Railway puts the visitor's address here. req.ip can be one of Railway's own machines.
    keyGenerator: req => ipKeyGenerator(req.headers['x-real-ip'] || req.ip),
    message: { message: 'Too many wrong passwords. Please wait 15 minutes and try again.' },
    standardHeaders: true,
    legacyHeaders: false
  })
}
