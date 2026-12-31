import Stripe from 'stripe';
import { prisma } from '../lib/db.js';
import { inProgress } from '../lib/shared.js';
import { getPeriodStart } from './getPeriodStart/getPeriodStart.js';
import { getPeriodEnd } from './getPeriodEnd/getPeriodEnd.js';
import { proMonth } from './proMonth/proMonth.js';
import { freeMonth } from './freeMonth/freeMonth.js';
import { isLateMessage } from './isLateMessage/isLateMessage.js';
import { digestsThatFit } from './digestsThatFit/digestsThatFit.js';
import { episodesLeft } from './episodesLeft/episodesLeft.js';
import { isPaid } from './isPaid/isPaid.js';
import { tokensShort } from './tokensShort/tokensShort.js';
import { isAdmin } from './isAdmin/isAdmin.js';
import { closeCheckouts } from './closeCheckouts/closeCheckouts.js';
import { customerFor } from './customerFor/customerFor.js';
import { keepNewestCheckout } from './keepNewestCheckout/keepNewestCheckout.js';
import { hasOpenPlan } from './hasOpenPlan/hasOpenPlan.js';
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

// What a digest costs: a full month of it, and only the episodes still to come this month.
// `making` are the ones being made now, from inProgress.among.
function digestCosts(digest, periodEnd, making) {
  const perEpisode = DIGEST_TOKEN_COST[digest.audioLength] || 8000;
  const unpaid = episodesLeft(digest, periodEnd, new Date()) - (isPaid(making, digest) ? 1 : 0);
  return {
    id: digest.id,
    month: perEpisode * DIGEST_FREQUENCY_MULTIPLIER[digest.frequency],
    left: perEpisode * Math.max(0, unpaid)
  };
}

/**
 * Says why there's no room for a new or changed digest, or null if it fits.
 * before is the same digest without the change, and nothing for a new one.
 */
export async function noRoomFor(userId, digest, before) {
  const usage = await getUsage(userId);
  const making = await inProgress.among(digest.id ? [digest.id] : []);
  const costs = d => d?.isActive ? digestCosts(d, usage.periodEnd, making) : { month: 0, left: 0 };

  const short = tokensShort({
    before: costs(before),
    after: costs(digest),
    others: usage.fitting.filter(({ id }) => id !== digest.id),
    used: usage.tokens,
    limit: usage.limit
  });
  if (!short) return null;

  const problem = short.wholeMonth
    ? "Your plan doesn't have room for this show."
    : "There isn't enough left this month for this show.";
  return { error: `${problem} ${await tokenHint(userId, short.wholeMonth)}` };
}

// What someone used this month, and their limit. A new month isn't saved until something is spent.
async function getMonth(userId) {
  const now = new Date();
  const pro = await proMonth(prisma, userId, now);
  if (pro) return { ...pro, limit: TIER_LIMITS.pro };
  return { ...await freeMonth(prisma, userId, now), limit: TIER_LIMITS.free };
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
  const making = await inProgress.among(digests.map(({ id }) => id));
  const costs = digests.map(digest => digestCosts(digest, month.periodEnd, making));
  const fitting = digestsThatFit(costs, month.limit);

  return {
    ...month,
    fitting,
    allocated: fitting.reduce((sum, { left }) => sum + left, 0)
  };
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
  const customer = await customerFor(prisma, stripe, { userId, email });

  await stripe.checkout.sessions.create({
    customer,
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

  // Two tabs can do this at the same moment, so the order matters: make a page, close all others, then look for
  // a plan. Whoever comes last sees what the other one made, so there's never a second page to pay on.
  const page = await keepNewestCheckout(stripe, customer);
  if (await hasOpenPlan(stripe, customer)) {
    await closeCheckouts(stripe, customer);
    return null;
  }
  if (!page) throw new Error('Another tab closed the payment page');
  return page;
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

  // Without a paid plan they go on with their free month, unless they have Pro anyway
  const stoppedPaying = ['past_due', 'unpaid', 'canceled'].includes(subscription.status);
  if (stoppedPaying && !(await hasPro(userId))) {
    // While it's past_due Stripe still tries the card, so their digests only stop when the plan has ended.
    // All of them, because together they may not fit the free plan. They can switch one that fits back on.
    if (planJustEnded(saved?.status, subscription.status)) {
      await prisma.digest.updateMany({ where: { userId, isActive: true }, data: { isActive: false } });
    }

    // One email per missed payment: Stripe can send more news while it's past_due.
    // Not awaited, because Stripe is waiting for our answer.
    if (subscription.status === 'past_due' && saved?.status === 'active') {
      emailPaymentFailed(prisma, resend, { userId, planId: subscription.id });
    }
  }
}

/**
 * Check if user has active subscription
 */
export async function hasActiveSubscription(userId) {
  const subscription = await prisma.subscription.findUnique({
    where: { userId },
    select: { status: true, currentPeriodEnd: true }
  });

  return subscription?.status === 'active' && subscription.currentPeriodEnd > new Date();
}

// Admins get what Pro gets, without paying
export async function hasPro(userId) {
  return (await isAdmin(prisma, userId)) || (await hasActiveSubscription(userId));
}

/**
 * Get remaining tokens for user
 *
 * Returns available tokens = limit - (consumed + allocated)
 * Allocated tokens are reserved for recurring digests
 */
export async function getRemainingTokens(userId) {
  const { limit, tokens, allocated } = await getUsage(userId);
  return Math.max(0, limit - tokens - allocated);
}

// For the messages that say there aren't enough tokens
export async function tokenHint(userId, tooBig) {
  const { periodEnd } = await getMonth(userId);
  return moreTokens({
    hasPro: await hasPro(userId),
    paymentFailed: await paymentFailed(prisma, userId),
    periodEnd,
    tooBig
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