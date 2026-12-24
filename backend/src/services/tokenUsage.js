import * as stripeService from './stripe.js';

// Simple token estimation (1 token ≈ 4 characters)
export function estimateTokens(text) {
  return Math.ceil(text.length / 4);
}

/**
 * Check if user has tokens available before making AI call
 *
 * @param userId - The user's database ID
 * @param estimatedTokens - Estimated tokens needed for the operation
 * @returns Object with allowed status, remaining tokens, and a message if it's not allowed
 */
export async function checkTokensAvailable(userId, estimatedTokens = 0) {
  const remainingTokens = await stripeService.getRemainingTokens(userId);

  if (remainingTokens > 0 && estimatedTokens <= remainingTokens) {
    return { allowed: true, remainingTokens };
  }

  const problem = remainingTokens > 0
    ? `This message needs ${estimatedTokens} tokens and you have ${remainingTokens} left.`
    : "You're out of tokens.";

  return {
    allowed: false,
    remainingTokens,
    message: `${problem} ${await stripeService.tokenHint(userId)}`
  };
}

/**
 * Track token usage after AI call completes
 */
export async function trackTokenUsage(
  userId,
  promptText,
  responseText,
  service = 'chat'
) {
  const promptTokens = estimateTokens(promptText);
  const responseTokens = estimateTokens(responseText);
  const totalTokens = promptTokens + responseTokens;

  console.log(`📊 Token usage for ${service}:`, {
    prompt: promptTokens,
    response: responseTokens,
    total: totalTokens
  });

  // Track the usage
  const allowed = await stripeService.trackUsage(userId, totalTokens);

  if (!allowed) {
    console.warn(`⚠️ User ${userId} exceeded token limit`);
  }

  return totalTokens;
}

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