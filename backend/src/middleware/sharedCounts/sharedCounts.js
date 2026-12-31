import { RedisStore } from 'rate-limit-redis'

// redis() says it once when there's trouble. The limits would say it again for every request.
const logger = {
  warn: console.warn,
  error: (error, about = '') => {
    if (!about.includes('store')) console.error(error, about)
  }
}

// Keeps the counts of a limit in Redis, so all servers count together. Every limit needs its own name.
// Without Redis nobody is stopped: a site without limits for a moment is better than no site.
export function sharedCounts(redis, name) {
  return {
    store: new RedisStore({ prefix: `limit:${name}:`, sendCommand: redis }),
    passOnStoreError: true,
    logger
  }
}
