import express from 'express';
import { authenticateToken } from '../middleware/auth.js';
import { prisma } from '../lib/db.js';
import * as stripeService from '../services/stripe.js';
import { digestProblem } from '../services/digestProblem/digestProblem.js';
import { firstEpisode } from '../services/firstEpisode/firstEpisode.js';
import { stopDigest } from '../services/stopDigest/stopDigest.js';
import { outOfTokensUntil } from '../services/outOfTokensUntil/outOfTokensUntil.js';
import { getUsageStats } from '../services/tokenUsage.js';
import { resetAlarm } from '../services/scheduler.service.js';
import { inProgress } from '../services/digest.service.js';
import { isWaiting } from '../services/isWaiting/isWaiting.js';
import { nextRunAt } from '../utils/schedule.js';

const router = express.Router();

// The Stop button behind an email's unsubscribe link. No login, the link itself is the proof.
router.post('/unsubscribe', async (req, res) => {
  try {
    const token = req.body?.token;
    const giveBackTokens = digest => stripeService.deallocateDigestTokens(
      digest.userId,
      stripeService.calculateDigestAllocation(digest.audioLength, digest.frequency)
    );

    if (typeof token !== 'string' || !(await stopDigest(prisma, token, giveBackTokens))) {
      return res.status(400).json({ error: "This unsubscribe link doesn't work" });
    }

    res.json({ message: 'Digest stopped' });
  } catch (error) {
    console.error('Unsubscribe error:', error);
    res.status(500).json({ error: 'Failed to stop the digest' });
  }
});

// Get all user digests
router.get('/', authenticateToken, async (req, res) => {
  try {
    const digests = await prisma.digest.findMany({
      where: { userId: req.user.id },
      include: {
        _count: { select: { deliveries: true } },
        deliveries: {
          take: 1,
          orderBy: { createdAt: 'desc' }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    const usage = await getUsageStats(req.user.id);
    const now = new Date();
    res.json(digests.map(digest => {
      const until = outOfTokensUntil(digest, stripeService.DIGEST_TOKEN_COST[digest.audioLength] || 8000, usage);
      const waiting = !until && isWaiting(digest, req.user, now);
      return {
        ...digest,
        outOfTokensUntil: until,
        progress: inProgress.progress(digest.id) ?? (waiting ? { step: 0, secondsLeft: null, percent: 0 } : null)
      };
    }));
  } catch (error) {
    console.error('Get digests error:', error);
    res.status(500).json({ error: 'Failed to fetch digests' });
  }
});

// Get digest by id
router.get('/:id', authenticateToken, async (req, res) => {
  try {
    const digest = await prisma.digest.findFirst({
      where: { id: req.params.id, userId: req.user.id },
      include: {
        _count: { select: { deliveries: true } },
        deliveries: {
          orderBy: { createdAt: 'desc' }
        }
      }
    })
    res.json(digest);
  } catch (error) {
    console.error('Get digest error:', error);
    res.status(500).json({ error: 'Failed to fetch digest' });
  }
})

router.delete('/audio/:id', authenticateToken, async (req, res) => {
  try {
    const delivery = await prisma.digestDelivery.findFirst({
      where: { id: req.params.id, digest: { userId: req.user.id } }
    })

    if (!delivery) {
      return res.status(404).json({ error: 'Delivery not found' });
    }

    await prisma.digestDelivery.delete({
      where: { id: req.params.id }
    })

    res.json({ message: 'Audio deleted successfully' });
  } catch (error) {
    console.error('Delete audio error:', error);
    res.status(500).json({ error: 'Failed to delete audio' });
  }
})

// Create new digest
router.post('/', authenticateToken, async (req, res) => {
  try {
    const { title, searchQuery, frequency, audioLength, timezone, rightAway, preferredHour = 8, preferredMinute = 0 } = req.body;

    // Validate required fields
    if (!title || !searchQuery || !frequency || !audioLength) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const isWhole = (value, max) => Number.isInteger(value) && value >= 0 && value <= max;
    if (!isWhole(preferredHour, 23) || !isWhole(preferredMinute, 59)) {
      return res.status(400).json({ error: 'Delivery time must be between 00:00 and 23:59' });
    }

    const hasSubscription = await stripeService.hasActiveSubscription(req.user.id);
    const otherActive = await prisma.digest.count({
      where: { userId: req.user.id, isActive: true }
    });

    const problem = digestProblem(
      { frequency, audioLength, isActive: true },
      { isPro: hasSubscription, otherActive }
    );
    if (problem) {
      const { status, ...body } = problem;
      return res.status(status).json(body);
    }

    // Calculate monthly token allocation
    const monthlyAllocation = stripeService.calculateDigestAllocation(audioLength, frequency);

    // Check if user can afford this allocation
    const canAllocate = await stripeService.allocateDigestTokens(req.user.id, monthlyAllocation);

    if (!canAllocate) {
      const remaining = await stripeService.getRemainingTokens(req.user.id);
      return res.status(403).json({ 
        error: `Not enough tokens. This digest needs ${monthlyAllocation} tokens/month. You have ${remaining} available.`,
        tokensNeeded: monthlyAllocation,
        tokensAvailable: remaining,
        upgradeRequired: !hasSubscription
      });
    }

    // Create digest
    const tz = timezone || 'UTC';
    const first = firstEpisode({ rightAway: rightAway === true, timezone: tz, preferredHour, preferredMinute }, new Date());
    // No date yet: startWaitingDigests sets it when they confirm their email
    if (rightAway === true && !req.user.emailVerified) first.nextGenerationAt = null;

    const digest = await prisma.digest.create({
      data: {
        userId: req.user.id,
        title,
        searchQuery,
        frequency,
        audioLength,
        timezone: tz,
        ...first
      }
    });

    resetAlarm();

    res.status(201).json({
      ...digest,
      tokensAllocated: monthlyAllocation,
      message: `Digest created! ${monthlyAllocation} tokens reserved for monthly generations.`
    });
  } catch (error) {
    console.error('Create digest error:', error);
    res.status(500).json({ error: 'Failed to create digest' });
  }
});

// Update digest
router.put('/:id', authenticateToken, async (req, res) => {
  try {
    const digest = await prisma.digest.findFirst({
      where: { id: req.params.id, userId: req.user.id }
    });

    if (!digest) {
      return res.status(404).json({ error: 'Digest not found' });
    }

    const updates = {};
    const fields = ['title', 'searchQuery', 'frequency', 'audioLength', 'isActive'];

    fields.forEach(field => {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    });

    // Changing any of these changes what the digest costs, so check the limits again
    const edited = { ...digest, ...updates };
    const costMayChange = ['frequency', 'audioLength', 'isActive'].some(field => edited[field] !== digest[field]);
    let extraTokens = 0;

    if (costMayChange) {
      const hasSubscription = await stripeService.hasActiveSubscription(req.user.id);
      const otherActive = await prisma.digest.count({
        where: { userId: req.user.id, isActive: true, id: { not: digest.id } }
      });

      const problem = digestProblem(edited, { isPro: hasSubscription, otherActive });
      if (problem) {
        const { status, ...body } = problem;
        return res.status(status).json(body);
      }

      const monthlyCost = d => d.isActive ? stripeService.calculateDigestAllocation(d.audioLength, d.frequency) : 0;
      extraTokens = monthlyCost(edited) - monthlyCost(digest);

      if (extraTokens > 0 && !(await stripeService.allocateDigestTokens(req.user.id, extraTokens))) {
        const remaining = await stripeService.getRemainingTokens(req.user.id);
        return res.status(403).json({
          error: `Not enough tokens. This change needs ${extraTokens} more tokens/month. You have ${remaining} available.`,
          tokensNeeded: extraTokens,
          tokensAvailable: remaining,
          upgradeRequired: !hasSubscription
        });
      }
    }

    // Recalculate next generation if frequency changed
    if (updates.frequency) {
      updates.nextGenerationAt = nextRunAt(edited);
    }

    const updated = await prisma.digest.update({
      where: { id: req.params.id },
      data: updates
    });

    // Only after the save worked, so a failed one can't free up tokens
    if (extraTokens < 0) {
      await stripeService.deallocateDigestTokens(req.user.id, -extraTokens);
    }

    resetAlarm();

    res.json(updated);
  } catch (error) {
    console.error('Update digest error:', error);
    res.status(500).json({ error: 'Failed to update digest' });
  }
});

// Generate digest manually (for testing)
router.post('/:id/generate', authenticateToken, async (req, res) => {
  try {
    const digest = await prisma.digest.findFirst({
      where: { id: req.params.id, userId: req.user.id }
    });

    if (!digest) {
      return res.status(404).json({ error: 'Digest not found' });
    }

    if (!req.user.emailVerified) {
      return res.status(403).json({ error: 'Please confirm your email first, so we know where to send it.' });
    }

    if (!digest.isActive) {
      return res.status(400).json({ error: 'This digest is paused. Switch it on first.' });
    }

    // Check if user has enough tokens for this generation
    const estimatedCost = stripeService.DIGEST_TOKEN_COST[digest.audioLength] || 8000;
    const remainingTokens = await stripeService.getRemainingTokens(req.user.id);
    
    if (remainingTokens < estimatedCost) {
      return res.status(403).json({ 
        error: `Not enough tokens. Need ${estimatedCost}, have ${remainingTokens}. Upgrade to Pro for more tokens!`,
        tokensNeeded: estimatedCost,
        tokensAvailable: remainingTokens,
        upgradeRequired: !(await stripeService.hasActiveSubscription(req.user.id))
      });
    }

    // Import dynamically to avoid circular dependencies
    const { generateDigest } = await import('../services/digest.service.js');
    const { delivery, emailError } = await generateDigest(digest.id);

    res.json({
      message: 'Digest generated successfully',
      audioUrl: delivery.audioUrl,
      deliveryId: delivery.id,
      emailed: !emailError,
      tokensUsed: estimatedCost
    });
  } catch (error) {
    if (error.message === 'Already being made') {
      return res.status(409).json({ error: 'This episode is already being made.' });
    }

    // The reason only goes in the log, because it can be raw text from Google
    console.error('Generate digest error:', error);
    res.status(500).json({ error: "We couldn't make this episode, and it didn't use any tokens. Please try again in a few minutes." });
  }
});

// Test email sending (development only)
router.post('/test-email', authenticateToken, async (req, res) => {
  if (process.env.NODE_ENV === 'production') {
    return res.status(404).json({ error: 'Not found' });
  }
  try {
    const { sendDigestEmail } = await import('../services/email.service.js');

    // Create test data
    const testDigest = {
      id: 'test-123',
      title: 'Test Email - AI News Daily',
      transcript: `Two tech experts discussing AI in a modern studio.
HOST: Welcome to today's AI digest test!
GUEST: Thanks for having me. This is a test email to verify our email system is working.
HOST: Everything looks great. The email delivery is functioning perfectly.
GUEST: Indeed! Your audio digest system is ready to go.`
    };

    const testAudioUrl = 'https://soundbyte-audio-news.s3.ap-southeast-2.amazonaws.com/test-audio.wav';

    // Send to user's email
    await sendDigestEmail(req.user.email, testDigest, testAudioUrl);

    res.json({
      message: 'Test email sent successfully',
      to: req.user.email
    });
  } catch (error) {
    console.error('Test email error:', error);
    res.status(500).json({ error: 'Failed to send test email: ' + error.message });
  }
});

// Trigger scheduler manually (development only)
router.post('/trigger-scheduler', authenticateToken, async (req, res) => {
  if (process.env.NODE_ENV === 'production') {
    return res.status(404).json({ error: 'Not found' });
  }
  try {
    const { triggerDigests } = await import('../services/scheduler.service.js');
    const results = await triggerDigests();

    res.json({
      message: 'Scheduler triggered',
      processed: results.length,
      results: results
    });
  } catch (error) {
    console.error('Trigger scheduler error:', error);
    res.status(500).json({ error: 'Failed to trigger scheduler' });
  }
});

// Delete digest
router.delete('/:id', authenticateToken, async (req, res) => {
  try {
    const digest = await prisma.digest.findFirst({
      where: { id: req.params.id, userId: req.user.id }
    });

    if (!digest) {
      return res.status(404).json({ error: 'Digest not found' });
    }

    // Deallocate tokens if digest is active (only active digests have allocated tokens)
    if (digest.isActive) {
      await stripeService.deallocateDigestTokens(
        req.user.id,
        stripeService.calculateDigestAllocation(digest.audioLength, digest.frequency)
      );
    }

    await prisma.digest.delete({
      where: { id: req.params.id }
    });

    res.json({ message: 'Digest deleted successfully' });
  } catch (error) {
    console.error('Delete digest error:', error);
    res.status(500).json({ error: 'Failed to delete digest' });
  }
});

export default router;