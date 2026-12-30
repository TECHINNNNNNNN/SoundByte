import { prisma } from '../lib/db.js'
import * as stripeService from './stripe.js'
import { payFirst } from './payFirst/payFirst.js'
import { takePayment } from './takePayment/takePayment.js'
import { dailyCount } from '../utils/dailyCount/dailyCount.js'

// `digestId` is only for a planned episode, because that's what we kept tokens for
async function take({ userId, price, digestId }) {
  const usage = await stripeService.getUsage(userId)
  const setAside = usage.fitting.find(({ id }) => id === digestId)?.left
  const taken = await takePayment(prisma, { usage, price, setAside })
  return taken ? { userId, periodStart: usage.periodStart } : null
}

const change = ({ month }, more) =>
  prisma.usage.updateMany({ where: month, data: { tokens: { increment: more } } })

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
  const usage = await stripeService.getUsage(userId);
  const total = usage.tokenLimit + usage.extraTokens;
  const used = usage.tokens + usage.allocatedTokens;
  const remaining = Math.max(0, total - used);
  const percentage = total > 0 ? (used / total) * 100 : 0;

  return {
    used: usage.tokens,
    allocated: usage.allocatedTokens,
    setAside: Object.fromEntries(usage.fitting.map(({ id, left }) => [id, left])), // Per digest
    limit: total,
    remaining,
    percentage: Math.round(percentage),
    periodStart: usage.periodStart,
    periodEnd: usage.periodEnd
  };
}
