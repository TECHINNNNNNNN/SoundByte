import express from 'express';
import { prisma } from '../lib/db.js';
import { authenticateToken } from '../middleware/auth.js';
import { paymentFailed } from '../services/paymentFailed/paymentFailed.js';
import * as stripeService from '../services/stripe.js';
import { isDevelopment } from '../utils/isDevelopment/isDevelopment.js';

const router = express.Router();

// Where Stripe brings them back to
function siteUrl() {
  if (isDevelopment()) return 'http://localhost:5173';
  if (!process.env.FRONTEND_URL) throw new Error('FRONTEND_URL is not set');
  return process.env.FRONTEND_URL;
}

// Create checkout session
router.post('/create-checkout-session', authenticateToken, async (req, res) => {
  try {
    const { id: userId, email } = req.user;

    const session = await stripeService.createCheckoutSession(
      userId,
      email,
      `${siteUrl()}/payment/success?session_id={CHECKOUT_SESSION_ID}`,
      `${siteUrl()}/payment/canceled`
    );
    if (!session) {
      return res.status(409).json({ message: "You already have a plan, so we didn't start a second one." });
    }

    res.json({ url: session.url });
  } catch (error) {
    console.error('Error creating checkout session:', error);
    res.status(500).json({ error: "We couldn't open the payment page. Please try again in a few minutes." });
  }
});

// Create customer portal session
router.post('/create-portal-session', authenticateToken, async (req, res) => {
  try {
    const { id: userId } = req.user;
    const session = await stripeService.createPortalSession(userId, `${siteUrl()}/profile`);

    res.json({ url: session.url });
  } catch (error) {
    console.error('Error creating portal session:', error);
    res.status(500).json({ error: "We couldn't open your billing page. Please try again in a few minutes." });
  }
});

// Get subscription status
router.get('/subscription-status', authenticateToken, async (req, res) => {
  try {
    const { id: userId } = req.user;
    const hasSubscription = await stripeService.hasActiveSubscription(userId);
    const hasPro = await stripeService.hasPro(userId);
    const remainingTokens = await stripeService.getRemainingTokens(userId);

    res.json({
      hasPro, // also true for admins, who don't pay
      hasSubscription,
      paymentFailed: await paymentFailed(prisma, userId),
      remainingTokens,
      tokenLimit: hasPro ? stripeService.TIER_LIMITS.pro : stripeService.TIER_LIMITS.free
    });
  } catch (error) {
    console.error('Error getting subscription status:', error);
    res.status(500).json({ error: 'Failed to get subscription status' });
  }
});

// Get usage statistics
router.get('/usage', authenticateToken, async (req, res) => {
  try {
    const { id: userId } = req.user;
    
    const usage = await stripeService.getUsage(userId);
    const { periodStart, periodEnd, tokens, allocated, limit } = usage;

    res.json({
      periodStart,
      periodEnd,
      tokensUsed: tokens,
      tokensAllocated: allocated,
      tokenLimit: limit,
      percentageUsed: Math.round((tokens + allocated) / limit * 100)
    });
  } catch (error) {
    console.error('Error getting usage:', error);
    res.status(500).json({ error: 'Failed to get usage' });
  }
});

export default router;