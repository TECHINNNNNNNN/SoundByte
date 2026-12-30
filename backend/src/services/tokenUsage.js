import { prisma } from '../lib/db.js'
import * as stripeService from './stripe.js'
import { payFirst } from './payFirst/payFirst.js'
import { takePayment } from './takePayment/takePayment.js'
import { dailyCount } from '../utils/dailyCount/dailyCount.js'

// `digestId` is only for a planned episode, because that's what we kept tokens for
async function take({ userId, price, digestId }) {
  const usage = await stripeService.getUsage(userId)
  const setAside = usage.fitting.find(({ id }) => id === digestId)?.left
  const taken = await takePayment(prisma, { usage, price, setAside }, new Date())
  return taken ? { table: usage.table, key: usage.key } : null
}

const change = ({ month: { table, key } }, more) =>
  prisma[table].updateMany({ where: key, data: { tokens: { increment: more } } })

// Everything that costs us money goes through pay. Three daily shows that fail all day are 9 failures.
export const { pay, giveBackAll } = payFirst({ take, change, failures: dailyCount(15) })

/**
 * Get current usage stats for user
 *
 * Returns detailed breakdown of token usage including:
 * - Tokens consumed
 * - Tokens allocated to digests
 * - Total limit
 * - Remaining available tokens
 */
export async function getUsageStats(userId) {
  const { tokens, allocated, limit, fitting, periodStart, periodEnd } = await stripeService.getUsage(userId);

  return {
    used: tokens,
    allocated,
    setAside: Object.fromEntries(fitting.map(({ id, left }) => [id, left])), // Per digest
    limit,
    remaining: Math.max(0, limit - tokens - allocated),
    percentage: Math.round((tokens + allocated) / limit * 100),
    periodStart,
    periodEnd
  };
}
