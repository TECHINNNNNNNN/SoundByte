import express from 'express'
import { authenticateToken } from '../middleware/auth.js'
import { confirmedOnly } from '../middleware/confirmedOnly/confirmedOnly.js'
import * as aiService from '../services/ai.service.js'
import { NotEnough, ThrownAway, TooManyFailures } from '../services/payFirst/payFirst.js'
import { recordingTurn } from '../services/recordingTurn/recordingTurn.js'
import { tokenHint } from '../services/stripe.js'

const router = express.Router()

const LONGEST_QUESTION = 2000 // Letters. The page allows 1,000.

// The answer comes in pieces over one open reply, each on a line of its own:
// {"id"}, then {"words"} many times, {"isMakingPodcast"} if there is one, and {"done"} or {"error"}
router.post('/answer', authenticateToken, confirmedOnly, async (req, res) => {
  const send = piece => {
    if (res.destroyed) return // They left
    if (!res.headersSent) res.set({ 'Content-Type': 'application/x-ndjson', 'Cache-Control': 'no-store' })
    res.write(`${JSON.stringify(piece)}\n`)
  }
  // Once the answer has started, it's too late for a status
  const fail = (status, error) => {
    if (!res.headersSent) return res.status(status).json({ error })
    send({ error })
    res.end()
  }

  const { user: { id: userId }, isFromApp } = req
  let done
  try {
    const { conversationId, message } = req.body
    const wantsPodcast = req.body.wantsPodcast === true

    if (typeof conversationId !== 'string' || typeof message !== 'string' || !message.trim()) {
      return fail(400, 'Missing conversationId or message')
    }
    const question = message.trim()
    if (question.length > LONGEST_QUESTION) return fail(400, "That's too long. Please make it shorter.")

    if (wantsPodcast) {
      done = recordingTurn(userId)
      if (!done) return fail(409, "We're still recording something for you. Please wait until it's ready.")
    }

    const { audioUrl } = await aiService.answer({ conversationId, userId, question, wantsPodcast, isFromApp, send })
    send({ done: true, audioUrl })
    res.end()
  } catch (error) {
    if (error instanceof ThrownAway) return fail(404, "This chat isn't here anymore.")
    if (error instanceof NotEnough) {
      return fail(403, `There isn't enough left this month for that. ${await tokenHint(userId, { isFromApp })}`)
    }
    if (error instanceof TooManyFailures) return fail(429, "This didn't work many times today. Please try again tomorrow.")

    console.error('AI route error:', error)
    fail(500, "We couldn't answer that, and it didn't cost you anything. Please try again.")
  } finally {
    done?.()
  }
})

export default router
