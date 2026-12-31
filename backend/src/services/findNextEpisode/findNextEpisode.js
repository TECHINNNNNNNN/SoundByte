import { makeAt } from '../makeAt/makeAt.js'

// When the next episode of anyone may be made, or undefined if there's none planned
export async function findNextEpisode(db) {
  const planned = { isActive: true, nextGenerationAt: { not: null }, user: { emailVerified: true } }
  const select = { nextGenerationAt: true, waitUntil: true }

  // Only a few have to wait for something, so those can all be looked at
  const [first, waiting] = await Promise.all([
    db.digest.findFirst({ where: { ...planned, waitUntil: null }, orderBy: { nextGenerationAt: 'asc' }, select }),
    db.digest.findMany({ where: { ...planned, waitUntil: { not: null } }, select })
  ])

  const [soonest] = [first, ...waiting].filter(Boolean).map(makeAt).sort((a, b) => a - b)
  return soonest
}
