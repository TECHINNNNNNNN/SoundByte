import Stripe from 'stripe';
import { prisma } from '../lib/db.js';
import { getPeriodStart } from './getPeriodStart/getPeriodStart.js';
import { getPeriodEnd } from './getPeriodEnd/getPeriodEnd.js';
import { isLateMessage } from './isLateMessage/isLateMessage.js';
import { digestsThatFit } from './digestsThatFit/digestsThatFit.js';
import { episodesLeft } from './episodesLeft/episodesLeft.js';
import { tokensShort } from './tokensShort/tokensShort.js';
import { isAdmin } from './isAdmin/isAdmin.js';
import { closeCheckouts } from './closeCheckouts/closeCheckouts.js';
import { hasOpenPlan } from './hasOpenPlan/hasOpenPlan.js';
import { lowerLimit } from './lowerLimit/lowerLimit.js';
import { planJustEnded } from './planJustEnded/planJustEnded.js';
import { currentPlan } from './currentPlan/currentPlan.js';
import { findPlanOwner } from './findPlanOwner/findPlanOwner.js';
import { moreTokens } from './moreTokens/moreTokens.js';
import { paymentFailed } from './paymentFailed/paymentFailed.js';
import { emailPaymentFailed } from './emailPaymentFailed/emailPaymentFailed.js';
import { resend } from './email.service.js';

// Initialize Stripe - latest API version as of Aug 2025
export const stripe = new Stripe(process.env.STRIPE_SECRET_KEY, {
  apiVersion: '2025-07-30.basil',
});

// Constants
export const TIER_LIMITS = {
  free: 50000,    // 50K tokens/month for free users: one weekly digest plus some chat
  pro: 500000,    // 500K tokens/month for pro users
};

export const PRICE_IDS = {
  pro: process.env.STRIPE_PRO_PRICE_ID,
  extraTokens: process.env.STRIPE_EXTRA_TOKENS_PRICE_ID,
};

// Digest token cost estimation (based on API usage patterns)
export const DIGEST_TOKEN_COST = {
  2: 5000,   // 2-min digest: news research + short dialogue formatting + TTS
  5: 8000,   // 5-min digest: More content, longer dialogue
  10: 15000  // 10-min digest: Extended content and dialogue
};

// How many episodes a digest makes in a full 30-day month. A weekly one makes 4 or 5,
// depending on the day it starts, so plan for 5.
export const DIGEST_FREQUENCY_MULTIPLIER = {
  'daily': 30,
  'weekly': 5,
  'monthly': 1
};

// What a digest costs: a full month of it, and only the episodes still to come this month
function digestCosts(digest, periodEnd) {
  const perEpisode = DIGEST_TOKEN_COST[digest.audioLength] || 8000;
  return {
    id: digest.id,
    month: perEpisode * DIGEST_FREQUENCY_MULTIPLIER[digest.frequency],
    left: perEpisode * episodesLeft(digest, periodEnd, new Date())
  };
}

/**
 * Says why there's no room for a new or changed digest, or null if it fits.
 * before is the same digest without the change, and nothing for a new one.
 */
export async function noRoomFor(userId, digest, before) {
  const usage = await getUsage(userId);
  const costs = d => d?.isActive ? digestCosts(d, usage.periodEnd) : { month: 0, left: 0 };

  const short = tokensShort({
    before: costs(before),
    after: costs(digest),
    others: usage.fitting.filter(({ id }) => id !== digest.id),
    used: usage.tokens,
    limit: usage.tokenLimit + usage.extraTokens
  });
  if (!short) return null;

  const { wholeMonth, needed, available } = short;
  return {
    error: wholeMonth
      ? `Not enough tokens. This digest needs ${needed} tokens a month, and your plan has room for ${available}.`
      : `Not enough tokens. This digest's episodes need ${needed} tokens until your tokens refill, and you have ${available} left.`,
    tokensNeeded: needed,
    tokensAvailable: available,
    upgradeRequired: !(await hasPro(userId))
  };
}

/**
 * Get current billing period for a user (30-day cycles)
 * 
 * Pro users: Based on Stripe subscription billing cycle
 * Free users: Based on first usage date (30-day rolling periods)
 * 
 * @param userId - The user's database ID
 * @returns Object with periodStart and periodEnd dates
 */
export async function getCurrentBillingPeriod(userId) {
  // Check if user has active Stripe subscription
  const subscription = await prisma.subscription.findUnique({
    where: { userId },
    select: { status: true, currentPeriodStart: true, currentPeriodEnd: true }
  });

  // Pro user: Use Stripe's exact billing cycle
  if (subscription?.status === 'active' && subscription.currentPeriodStart) {
    return { periodStart: subscription.currentPeriodStart, periodEnd: subscription.currentPeriodEnd };
  }

  // Free user: Check for existing usage period
  const existingUsage = await prisma.usage.findFirst({
    where: { 
      userId,
      periodEnd: { gt: new Date() } // Find current active period
    },
    orderBy: { periodEnd: 'desc' }
  });

  if (existingUsage) {
    return {
      periodStart: existingUsage.periodStart,
      periodEnd: existingUsage.periodEnd
    };
  }

  // No existing period: Create new 30-day period starting now
  const periodStart = new Date();
  const periodEnd = new Date(periodStart);
  periodEnd.setDate(periodEnd.getDate() + 30); // Exactly 30 days forward

  return { periodStart, periodEnd };
}

// This month's row. A new month isn't saved until something is spent, so until then this
// returns what it starts with.
async function getMonth(userId) {
  const { periodStart, periodEnd } = await getCurrentBillingPeriod(userId);

  const saved = await prisma.usage.findUnique({
    where: { userId_periodStart: { userId, periodStart } }
  });
  if (saved) return saved;

  const tokenLimit = (await hasPro(userId)) ? TIER_LIMITS.pro : TIER_LIMITS.free;
  return { userId, periodStart, periodEnd, tokens: 0, tokenLimit, extraTokens: 0 };
}

/**
 * This month's usage, with the tokens set aside for the episodes still to come. Those are
 * counted again every time, so they're right whatever was paused, edited or deleted.
 */
export async function getUsage(userId) {
  const month = await getMonth(userId);
  const digests = await prisma.digest.findMany({
    where: { userId, isActive: true },
    orderBy: { createdAt: 'asc' }
  });
  const costs = digests.map(digest => digestCosts(digest, month.periodEnd));
  const fitting = digestsThatFit(costs, month.tokenLimit + month.extraTokens);

  return {
    ...month,
    fitting,
    allocatedTokens: fitting.reduce((sum, { left }) => sum + left, 0)
  };
}

/**
 * Create or retrieve Stripe customer
 * 
 * This function ensures that the Stripe customer ID stored in our database
 * actually exists in Stripe. If it doesn't exist (e.g., from test mode data),
 * it will clear the invalid ID and create a new customer.
 * 
 * @param userId - The user's database ID
 * @param email - The user's email address
 * @param name - Optional user name
 * @returns The valid Stripe customer ID
 */
export async function getOrCreateCustomer(userId, email, name) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { stripeCustomerId: true }
  });

  // If we have a customer ID stored, verify it exists in Stripe
  if (user?.stripeCustomerId) {
    try {
      // Attempt to retrieve the customer from Stripe to verify it exists
      await stripe.customers.retrieve(user.stripeCustomerId);
      console.log(`✓ Valid Stripe customer found: ${user.stripeCustomerId}`);
      return user.stripeCustomerId;
    } catch (error) {
      // Customer doesn't exist in Stripe (common when switching from test to live mode)
      if (error.code === 'resource_missing') {
        console.warn(`⚠️  Invalid customer ID ${user.stripeCustomerId} for user ${userId}. Clearing and creating new customer.`);
        
        // Clear the invalid customer ID from database
        await prisma.user.update({
          where: { id: userId },
          data: { stripeCustomerId: null }
        });
      } else {
        // Some other Stripe error - log and rethrow
        console.error('Error retrieving Stripe customer:', error);
        throw error;
      }
    }
  }

  // Create new Stripe customer
  console.log(`Creating new Stripe customer for user ${userId}`);
  const customer = await stripe.customers.create({
    email,
    name: name || undefined,
    metadata: { userId }
  });

  // Save to database
  await prisma.user.update({
    where: { id: userId },
    data: { stripeCustomerId: customer.id }
  });

  console.log(`✓ New Stripe customer created: ${customer.id}`);
  return customer.id;
}

/**
 * Create checkout session for subscription, or null if they already have a plan
 */
export async function createCheckoutSession(
  userId,
  email,
  successUrl,
  cancelUrl
) {
  const customerId = await getOrCreateCustomer(userId, email);

  // Close first, then look, so a page paid in between still counts as a plan
  await closeCheckouts(stripe, customerId);
  if (await hasOpenPlan(stripe, customerId)) return null;

  return await stripe.checkout.sessions.create({
    customer: customerId,
    payment_method_types: ['card'],
    line_items: [{
      price: PRICE_IDS.pro,
      quantity: 1,
    }],
    mode: 'subscription',
    success_url: successUrl,
    cancel_url: cancelUrl,
    metadata: { userId },
    subscription_data: {
      metadata: { userId }  // Ensures userId is ALWAYS in subscription metadata
    },
    client_reference_id: userId  // Backup reference
  });
}

/**
 * Create customer portal session
 * 
 * This allows users to manage their subscription, payment methods, and billing history.
 * If the customer ID is invalid, it will throw an error since the portal requires
 * an existing customer with a subscription.
 */
export async function createPortalSession(userId, returnUrl) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { stripeCustomerId: true }
  });

  if (!user?.stripeCustomerId) {
    throw new Error('No Stripe customer found. Please subscribe first.');
  }

  try {
    // Verify customer exists in Stripe before creating portal session
    await stripe.customers.retrieve(user.stripeCustomerId);
    
    return await stripe.billingPortal.sessions.create({
      customer: user.stripeCustomerId,
      return_url: returnUrl,
    });
  } catch (error) {
    if (error.code === 'resource_missing') {
      // Clear invalid customer ID
      await prisma.user.update({
        where: { id: userId },
        data: { stripeCustomerId: null }
      });
      throw new Error('Invalid customer data. Please contact support or try subscribing again.');
    }
    throw error;
  }
}

/**
 * Handle subscription updates from webhooks
 */
export async function handleSubscriptionUpdate(message) {
  const userId = await findPlanOwner(prisma, message);
  if (!userId) {
    console.log('No one here has this plan:', message.id);
    return;
  }

  // Deleting an account ends its plan, so Stripe tells us about someone who's already gone
  if (!(await prisma.user.findUnique({ where: { id: userId } }))) {
    console.log('Skipped message about a deleted account:', message.id);
    return;
  }

  // Messages can arrive late or in the wrong order, so ask Stripe how the plan is right now
  const subscription = await currentPlan(stripe, message.id);

  const saved = await prisma.subscription.findUnique({ where: { userId } });
  if (isLateMessage(saved, subscription)) {
    console.log('Skipped late message for subscription:', subscription.id);
    return;
  }

  const details = {
    stripeSubscriptionId: subscription.id,
    stripePriceId: subscription.items.data[0].price.id,
    status: subscription.status,
    currentPeriodStart: getPeriodStart(subscription),
    currentPeriodEnd: getPeriodEnd(subscription),
    cancelAtPeriodEnd: subscription.cancel_at_period_end || false,
  };

  // One row per person, so a new subscription replaces the old one
  await prisma.subscription.upsert({
    where: { userId },
    create: { userId, ...details },
    update: details
  });

  // Initialize usage tracking for active subscriptions
  if (subscription.status === 'active') {
    const month = await getMonth(userId);
    await prisma.usage.upsert({
      where: { userId_periodStart: { userId, periodStart: month.periodStart } },
      create: { ...month, tokenLimit: TIER_LIMITS.pro },
      update: {
        // Upgrade to Pro tier limits (keeps existing token consumption)
        tokenLimit: TIER_LIMITS.pro
      }
    });
  }

  // Not paying means the free limit, unless they have Pro anyway
  const stoppedPaying = ['past_due', 'unpaid', 'canceled'].includes(subscription.status);
  if (stoppedPaying && !(await hasPro(userId))) {
    await lowerLimit(prisma, userId, TIER_LIMITS.free, new Date());
    // While it's past_due Stripe still tries the card, so only an ended plan starts over
    if (planJustEnded(saved?.status, subscription.status)) await resetToFreeTier(userId);

    // One email per missed payment: Stripe can send more news while it's past_due.
    // Not awaited, because Stripe is waiting for our answer.
    if (subscription.status === 'past_due' && saved?.status === 'active') {
      emailPaymentFailed(prisma, resend, { userId, planId: subscription.id, tokenLimit: TIER_LIMITS.free });
    }
  }
}

/**
 * Reset user to free tier when subscription ends
 * Creates a fresh 30-day billing period with free tier limits
 * Also deactivates digests that exceed free tier limits
 */
export async function resetToFreeTier(userId) {
  console.log(`Resetting user ${userId} to free tier`);

  // Create new 30-day period starting now
  const periodStart = new Date();
  const periodEnd = new Date(periodStart);
  periodEnd.setDate(periodEnd.getDate() + 30);

  // Use upsert to handle case where usage record already exists for this period
  await prisma.usage.upsert({
    where: { userId_periodStart: { userId, periodStart } },
    create: {
      userId,
      periodStart,
      periodEnd,
      tokens: 0,
      tokenLimit: TIER_LIMITS.free,
      extraTokens: 0
    },
    update: {
      // Reset to free tier limits
      tokens: 0,
      tokenLimit: TIER_LIMITS.free
    }
  });

  // Deactivate all active digests - they likely exceed free tier limits
  // User can reactivate smaller digests manually if they fit within 10K tokens
  const deactivatedDigests = await prisma.digest.updateMany({
    where: { userId, isActive: true },
    data: { isActive: false }
  });

  if (deactivatedDigests.count > 0) {
    console.log(`Deactivated ${deactivatedDigests.count} digest(s) for user ${userId} due to subscription cancellation`);
  }

  console.log(`Created fresh free tier period for user ${userId}: ${periodStart.toISOString()} - ${periodEnd.toISOString()}`);
}

/**
 * Check if user has active subscription
 */
export async function hasActiveSubscription(userId) {
  const subscription = await prisma.subscription.findUnique({
    where: { userId },
    select: { status: true, currentPeriodEnd: true }
  });

  console.log('Database subscription check:', {
    userId,
    subscription,
    isActive: subscription?.status === 'active',
    isCurrent: subscription?.currentPeriodEnd ? subscription.currentPeriodEnd > new Date() : false
  });

  return subscription?.status === 'active' && subscription.currentPeriodEnd > new Date();
}

// Admins get what Pro gets, without paying
export async function hasPro(userId) {
  return (await isAdmin(prisma, userId)) || (await hasActiveSubscription(userId));
}

/**
 * Track token usage - returns true if within limits
 * 
 * Adds to this month's usage, or saves the new month if this is its first use.
 * @param userId - The user's database ID
 * @param tokens - Number of tokens to track
 * @returns true if user is within limits, false if over limit
 */
export async function trackUsage(userId, tokens) {
  const month = await getMonth(userId);

  await prisma.usage.upsert({
    where: { userId_periodStart: { userId, periodStart: month.periodStart } },
    create: { ...month, tokens },
    update: { tokens: { increment: tokens } }
  });

  // Check if within limits: consumed + allocated must not exceed available
  const usage = await getUsage(userId);
  const available = usage.tokenLimit + usage.extraTokens;
  const consumed = usage.tokens + usage.allocatedTokens;

  return consumed <= available;
}

/**
 * Get remaining tokens for user
 *
 * Returns available tokens = (limit + extra) - (consumed + allocated)
 * Allocated tokens are reserved for recurring digests
 */
export async function getRemainingTokens(userId) {
  const usage = await getUsage(userId);

  // Calculate: available - (consumed + allocated)
  const available = usage.tokenLimit + usage.extraTokens;
  const used = usage.tokens + usage.allocatedTokens;
  
  return Math.max(0, available - used);
}

// For the messages that say there aren't enough tokens
export async function tokenHint(userId) {
  const { periodEnd } = await getCurrentBillingPeriod(userId);
  return moreTokens({
    hasPro: await hasPro(userId),
    paymentFailed: await paymentFailed(prisma, userId),
    periodEnd
  }, new Date());
}

/**
 * Verify webhook signature (security)
 */
export function constructWebhookEvent(
  payload,
  signature
) {
  return stripe.webhooks.constructEvent(
    payload,
    signature,
    process.env.STRIPE_WEBHOOK_SECRET
  );
}