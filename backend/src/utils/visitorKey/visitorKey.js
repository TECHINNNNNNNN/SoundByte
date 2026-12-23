import { ipKeyGenerator } from 'express-rate-limit'

// Which connection a request came from, for counting tries.
// Railway puts the visitor's address in x-real-ip. req.ip can be one of Railway's own machines.
export function visitorKey(req) {
  return ipKeyGenerator(req.headers['x-real-ip'] || req.ip)
}
