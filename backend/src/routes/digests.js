import express from 'express';
import { authenticateToken } from '../middleware/auth.js';
import { prisma } from '../lib/db.js';
import * as stripeService from '../services/stripe.js';
import { digestProblem } from '../services/digestProblem/digestProblem.js';
import { digestTextProblem } from '../services/digestTextProblem/digestTextProblem.js';
import { showStyleProblem } from '../services/showStyleProblem/showStyleProblem.js';
import { deliveryTimeProblem } from '../services/deliveryTimeProblem/deliveryTimeProblem.js';
import { paymentFailed } from '../services/paymentFailed/paymentFailed.js';
import { firstEpisode } from '../services/firstEpisode/firstEpisode.js';
import { nextAtNewTime } from '../services/nextAtNewTime/nextAtNewTime.js';
import { nextOnDay } from '../services/nextOnDay/nextOnDay.js';
import { nextAfterPause } from '../services/nextAfterPause/nextAfterPause.js';
import { stopDigest } from '../services/stopDigest/stopDigest.js';
import { outOfTokensUntil } from '../services/outOfTokensUntil/outOfTokensUntil.js';
import { getUsageStats } from '../services/tokenUsage.js';
import { removeAudio } from '../services/s3.service.js';
import { resetAlarm } from '../services/scheduler.service.js';
import { inProgress } from '../services/digest.service.js';
import { isWaiting } from '../services/isWaiting/isWaiting.js';
import { nextTryAt } from '../services/nextTryAt/nextTryAt.js';
import { planFrom } from '../services/planFrom/planFrom.js';
import { NotEnough, ThrownAway, TooManyFailures } from '../services/payFirst/payFirst.js';
import { paidEpisodes } from '../services/paidEpisodes/paidEpisodes.js';
import { recordingTurn } from '../services/recordingTurn/recordingTurn.js';
import { isTaken } from '../utils/isTaken/isTaken.js';
import { isUuid } from '../utils/isUuid/isUuid.js';
import { nextRunAt, validTimeZone } from '../utils/schedule.js';
import { weekdayIn } from '../utils/weekdayIn/weekdayIn.js';

const router = express.Router();

// What a page needs to show an episode and play it. Its script and research are long, and nobody reads them there.
const EPISODE = { id: true, audioUrl: true, createdAt: true };

// Saves a change to a show they already have, and answers
async function saveChanges(digest, wanted, { user, isFromApp }, res) {
  const updates = {};
  const fields = [
    'title', 'searchQuery', 'frequency', 'audioLength', 'language', 'mood', 'hosts', 'isActive',
    'preferredHour', 'preferredMinute'
  ];

  fields.forEach(field => {
    if (wanted[field] !== undefined) {
      updates[field] = wanted[field];
    }
  });

  const edited = { ...digest, ...updates };
  const { weekday } = wanted; // We only keep the date of the next episode, and later ones come 7 days after it
  const wrong = digestTextProblem(edited) ?? showStyleProblem(edited) ?? deliveryTimeProblem({ ...edited, weekday });
  if (wrong) return res.status(400).json({ error: wrong });

  const changed = (...names) => names.some(name => edited[name] !== digest[name]);
  const newDay = edited.frequency === 'weekly' && weekday && digest.nextGenerationAt
    && (changed('frequency') || weekday !== weekdayIn(digest.nextGenerationAt, digest.timezone));

  // Changing any of these changes what the digest costs, so check the limits again
  const costMayChange = changed('frequency', 'audioLength', 'isActive');

  if (costMayChange) {
    const isPro = await stripeService.hasPro(user.id);
    const otherActive = await prisma.digest.count({
      where: { userId: user.id, isActive: true, id: { not: digest.id } }
    });

    const problem = digestProblem(edited, {
      isPro, otherActive, paymentFailed: await paymentFailed(prisma, user.id), isFromApp
    });
    if (problem) {
      const { status, ...body } = problem;
      return res.status(status).json(body);
    }
  }

  // Plan the next episode again. One without a date still waits for a confirmed email.
  const now = new Date();
  const isBeingMade = inProgress.progress(digest.id) !== null;
  if (newDay) {
    updates.nextGenerationAt = nextOnDay({ ...edited, weekday }, await planFrom(prisma, digest, { isBeingMade, now }));
  } else if (digest.nextGenerationAt && changed('frequency')) {
    updates.nextGenerationAt = nextRunAt(edited, await planFrom(prisma, digest, { isBeingMade, now }));
  } else if (digest.nextGenerationAt && changed('preferredHour', 'preferredMinute')) {
    updates.nextGenerationAt = nextAtNewTime(digest, edited, { isBeingMade, now });
  }
  if (edited.isActive && !digest.isActive) {
    updates.nextGenerationAt = nextAfterPause({ ...edited, ...updates }, now);
  }

  // An earlier day can mean one more episode this month
  if (costMayChange || updates.nextGenerationAt) {
    const noRoom = await stripeService.noRoomFor(user.id, { ...digest, ...updates }, { before: digest, isFromApp });
    if (noRoom) return res.status(403).json(noRoom);
  }

  const updated = await prisma.digest.update({
    where: { id: digest.id },
    data: updates
  });

  resetAlarm();

  res.json(updated);
}

// Some email apps open the address behind their Unsubscribe button instead of posting to it.
// Only show our page then, because virus scanners open every link in an email too.
router.get('/unsubscribe/:token', (req, res) => {
  res.redirect(`${process.env.CLIENT_URL}/unsubscribe#${req.params.token}`);
});

// Our Stop button, and the Unsubscribe button of Gmail and others, which has the token in
// the address. No login, the token itself is the proof.
router.post(['/unsubscribe', '/unsubscribe/:token'], async (req, res) => {
  try {
    const token = req.params.token ?? req.body?.token;
    if (typeof token !== 'string' || !(await stopDigest(prisma, token))) {
      return res.status(400).json({ error: "This unsubscribe link doesn't work" });
    }

    res.json({ message: 'Digest stopped' });
  } catch (error) {
    console.error('Unsubscribe error:', error);
    res.status(500).json({ error: "We couldn't stop this show. Please try again." });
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
          select: EPISODE,
          take: 1,
          orderBy: { createdAt: 'desc' }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    const usage = await getUsageStats(req.user.id);
    const now = new Date();
    res.json(digests.map(digest => {
      const until = paidEpisodes.has(digest)
        ? null
        : outOfTokensUntil(digest, stripeService.DIGEST_TOKEN_COST[digest.audioLength] || 8000, usage);
      const waiting = !until && isWaiting(digest, req.user, now);
      return {
        ...digest,
        outOfTokensUntil: until,
        nextTryAt: nextTryAt(digest),
        progress: inProgress.progress(digest.id) ?? (waiting ? { step: 0, secondsLeft: null } : null)
      };
    }));
  } catch (error) {
    console.error('Get digests error:', error);
    res.status(500).json({ error: "We couldn't get your shows. Please try again." });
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
          select: EPISODE,
          orderBy: { createdAt: 'desc' }
        }
      }
    })
    if (!digest) return res.status(404).json({ error: 'Digest not found' });

    res.json(digest);
  } catch (error) {
    console.error('Get digest error:', error);
    res.status(500).json({ error: "We couldn't get this show. Please try again." });
  }
})

router.delete('/audio/:id', authenticateToken, async (req, res) => {
  try {
    const delivery = await prisma.digestDelivery.findFirst({
      where: { id: req.params.id, digest: { userId: req.user.id } }
    })

    if (!delivery) {
      return res.status(404).json({ error: "This episode isn't here anymore." });
    }

    // The file goes first. If that fails, the episode is still there to try again.
    await removeAudio([delivery.audioUrl])
    await prisma.digestDelivery.delete({
      where: { id: req.params.id }
    })

    res.json({ message: 'Audio deleted successfully' });
  } catch (error) {
    console.error('Delete audio error:', error);
    res.status(500).json({ error: "We couldn't throw this episode away. Please try again." });
  }
})

// Create new digest
router.post('/', authenticateToken, async (req, res) => {
  try {
    const {
      id, title, searchQuery, frequency, audioLength, timezone, rightAway, preferredHour = 8, preferredMinute = 0,
      weekday, language = 'english', mood = 'news', hosts = 'classic'
    } = req.body;

    // Validate required fields
    if (!title || !searchQuery || !frequency || !audioLength) {
      return res.status(400).json({ error: 'Missing required fields' });
    }
    if (id !== undefined && !isUuid(id)) return res.status(400).json({ error: 'The id must be a UUID' });

    const choices = { title, searchQuery, frequency, audioLength, language, mood, hosts };
    const time = { preferredHour, preferredMinute, weekday };
    const wrong = digestTextProblem(choices) ?? showStyleProblem(choices) ?? deliveryTimeProblem(time);
    if (wrong) return res.status(400).json({ error: wrong });

    // The page sends the same id every time they press. So when our answer got lost and they press again, we find the
    // show here. Whatever they changed on the paper meanwhile is saved, and nobody gets the same show twice.
    const pressedAgain = async () => {
      const show = id && await prisma.digest.findFirst({ where: { id, userId: req.user.id } });
      if (show) await saveChanges(show, rightAway === true ? choices : { ...choices, ...time }, req, res);
      return Boolean(show);
    };
    if (await pressedAgain()) return;

    const isPro = await stripeService.hasPro(req.user.id);
    const otherActive = await prisma.digest.count({
      where: { userId: req.user.id, isActive: true, id: { not: id } }
    });

    const problem = digestProblem(
      { frequency, audioLength, isActive: true },
      { isPro, otherActive, paymentFailed: await paymentFailed(prisma, req.user.id), isFromApp: req.isFromApp }
    );
    if (problem) {
      const { status, ...body } = problem;
      return res.status(status).json(body);
    }

    const tz = validTimeZone(timezone || 'UTC');
    const first = firstEpisode({
      rightAway: rightAway === true, timezone: tz, preferredHour, preferredMinute,
      weekday: frequency === 'weekly' ? weekday : null
    }, new Date());
    // No date yet: startWaitingDigests sets it when they confirm their email
    if (rightAway === true && !req.user.emailVerified) first.nextGenerationAt = null;

    const noRoom = await stripeService.noRoomFor(
      req.user.id,
      { id, frequency, audioLength, timezone: tz, isActive: true, ...first },
      { isFromApp: req.isFromApp }
    );
    if (noRoom) return res.status(403).json(noRoom);

    let digest;
    try {
      digest = await prisma.digest.create({
        data: { id, userId: req.user.id, ...choices, timezone: tz, ...first }
      });
    } catch (error) {
      if (!isTaken(error)) throw error;
      // Both presses got here at the same time, and the other one was just saved
      if (await pressedAgain()) return;
      return res.status(409).json({ error: 'This id is taken' });
    }

    resetAlarm();

    res.status(201).json(digest);
  } catch (error) {
    console.error('Create digest error:', error);
    res.status(500).json({ error: "We couldn't order this show. Please try again." });
  }
});

// Update digest
router.put('/:id', authenticateToken, async (req, res) => {
  try {
    const digest = await prisma.digest.findFirst({
      where: { id: req.params.id, userId: req.user.id }
    });

    if (!digest) {
      return res.status(404).json({ error: "This show isn't here anymore." });
    }

    await saveChanges(digest, req.body, req, res);
  } catch (error) {
    console.error('Update digest error:', error);
    res.status(500).json({ error: "We couldn't change this show. Please try again." });
  }
});

// "Make one now"
router.post('/:id/generate', authenticateToken, async (req, res) => {
  let done;
  try {
    const digest = await prisma.digest.findFirst({
      where: { id: req.params.id, userId: req.user.id }
    });

    if (!digest) {
      return res.status(404).json({ error: "This show isn't here anymore." });
    }

    if (!req.user.emailVerified) {
      return res.status(403).json({ error: 'Please confirm your email first, so we know where to send it.' });
    }

    if (!digest.isActive) {
      return res.status(400).json({ error: 'This show is paused. Start it again first.' });
    }

    done = recordingTurn(req.user.id);
    if (!done) {
      return res.status(409).json({ error: "We're still making one for you. Please wait until it's ready." });
    }

    // Import dynamically to avoid circular dependencies
    const { generateDigest } = await import('../services/digest.service.js');
    const { delivery, emailError } = await generateDigest(digest.id);

    res.json({
      message: 'Digest generated successfully',
      audioUrl: delivery.audioUrl,
      deliveryId: delivery.id,
      emailed: !emailError
    });
  } catch (error) {
    if (error.message === 'Already being made') {
      return res.status(409).json({ error: 'This episode is already being made.' });
    }
    if (error instanceof NotEnough) {
      const hint = await stripeService.tokenHint(req.user.id, { isFromApp: req.isFromApp });
      return res.status(403).json({ error: `There isn't enough left this month for another episode. ${hint}` });
    }
    if (error instanceof ThrownAway) {
      return res.status(404).json({ error: "This show isn't here anymore." });
    }
    if (error instanceof TooManyFailures) {
      return res.status(429).json({ error: "This didn't work many times today. Please try again tomorrow." });
    }

    // The reason only goes in the log, because it can be raw text from Google
    console.error('Generate digest error:', error);
    res.status(500).json({ error: "We couldn't make this episode, and it didn't cost you anything. Please try again in a few minutes." });
  } finally {
    done?.();
  }
});

// Delete digest
router.delete('/:id', authenticateToken, async (req, res) => {
  try {
    const digest = await prisma.digest.findFirst({
      where: { id: req.params.id, userId: req.user.id },
      include: { deliveries: { select: { audioUrl: true } } }
    });

    if (!digest) {
      return res.status(404).json({ error: "This show isn't here anymore." });
    }

    await removeAudio(digest.deliveries.map(({ audioUrl }) => audioUrl));
    await prisma.digest.delete({
      where: { id: req.params.id }
    });

    res.json({ message: 'Digest deleted successfully' });
  } catch (error) {
    console.error('Delete digest error:', error);
    res.status(500).json({ error: "We couldn't throw this show away. Please try again." });
  }
});

export default router;