import express from 'express'
import { authenticateToken } from '../middleware/auth.js'
import * as aiService from '../services/ai.service.js'
import * as tokenUsage from '../services/tokenUsage.js'

const router = express.Router()

router.post('/message', authenticateToken, async (req, res) => {
  try {
    const { conversationId, message } = req.body
    const userId = req.user.id

    if (typeof conversationId !== 'string' || typeof message !== 'string' || !message.trim()) {
      return res.status(400).json({ error: 'Missing conversationId or message' })
    }

    const estimated = tokenUsage.estimateTokens(message)
    const tokenCheck = await tokenUsage.checkTokensAvailable(userId, estimated)
    if (!tokenCheck.allowed) {
      return res.status(403).json({
        error: tokenCheck.message,
        remainingTokens: tokenCheck.remainingTokens
      })
    }

    const result = await aiService.processMessage(
      conversationId,
      message,
      userId
    )

    await tokenUsage.trackTokenUsage(
      userId,
      message,
      result.text,
      'chat'
    )

    return res.json({
      content: result.text,
      messageId: result.messageId,
      audioUrl: result.audioUrl,
      usedSearchTool: result.usedSearchTool,
      remainingTokens: await tokenUsage.getUsageStats(userId).then(stats => stats.remaining)
    })

  } catch (error) {
    if (error.message === 'Conversation not found') {
      return res.status(404).json({ error: "We couldn't find this chat" })
    }
    console.error('AI route error:', error)
    res.status(500).json({ error: "We couldn't answer that, and it didn't use any tokens. Please try again." })
  }
})

router.get('/usage', authenticateToken, async (req, res) => {
  try {
    const stats = await tokenUsage.getUsageStats(req.user.id)
    res.json(stats)
  } catch (error) {
    console.error('Usage stats error:', error)
    res.status(500).json({ error: 'Failed to fetch usage' })
  }
})

export default router