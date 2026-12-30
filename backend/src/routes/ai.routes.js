import express from 'express'
import { authenticateToken } from '../middleware/auth.js'
import * as aiService from '../services/ai.service.js'
import * as tokenUsage from '../services/tokenUsage.js'

const router = express.Router()

// The answer comes in pieces over one open reply, each on a line of its own:
// {"id"}, then {"words"} many times, {"isMakingPodcast"} if there is one, and {"done"} or {"error"}
router.post('/answer', authenticateToken, async (req, res) => {
  const send = piece => {
    if (res.destroyed) return // They left
    if (!res.headersSent) res.set({ 'Content-Type': 'application/x-ndjson', 'Cache-Control': 'no-store' })
    res.write(`${JSON.stringify(piece)}\n`)
  }

  try {
    const { conversationId, message, wantsPodcast } = req.body
    const userId = req.user.id

    if (typeof conversationId !== 'string' || typeof message !== 'string' || !message.trim()) {
      return res.status(400).json({ error: 'Missing conversationId or message' })
    }

    const question = message.trim()
    const tokenCheck = await tokenUsage.checkTokensAvailable(userId, tokenUsage.estimateTokens(question))
    if (!tokenCheck.allowed) return res.status(403).json({ error: tokenCheck.message })

    const { content, audioUrl } = await aiService.answer({
      conversationId, userId, question, wantsPodcast: wantsPodcast === true, send
    })
    await tokenUsage.trackTokenUsage(userId, question, content, 'chat')
      .catch(error => console.error("Couldn't count this answer:", error))

    send({ done: true, audioUrl })
    res.end()
  } catch (error) {
    if (error.message === 'Conversation not found') {
      return res.status(404).json({ error: "This chat isn't here anymore." })
    }
    console.error('AI route error:', error)
    const problem = { error: "We couldn't answer that, and it didn't cost you anything. Please try again." }
    if (!res.headersSent) return res.status(500).json(problem)
    send(problem)
    res.end()
  }
})

export default router
