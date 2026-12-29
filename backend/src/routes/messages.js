import express from 'express'
import { prisma } from "../lib/db.js"
import { authenticateToken } from "../middleware/auth.js"

const router = express.Router()

// add a message to a conversation
router.post('/:conversationId/messages', authenticateToken, async (req, res) => {
    try {
        const { conversationId } = req.params
        const { content } = req.body

        if (typeof content !== 'string' || content.trim() === '') {
            return res.status(400).json({ error: 'Content is required' })
        }

        // verify conversation belongs to user
        const conversation = await prisma.conversation.findFirst({
            where: {
                id: conversationId,
                userId: req.user.id
            }
        })

        if (!conversation) {
            return res.status(404).json({ error: "This chat isn't here anymore." })
        }

        // create the message
        const message = await prisma.message.create({
            data: {
                conversationId,
                content: content.trim(),
                role: 'user', // never taken from the request, or people could write replies for the AI
                metadata: {}
            }
        })

        // update conversation's updatedAt timestamp
        await prisma.conversation.update({
            where: { id: conversationId },
            data: { updatedAt: new Date() }
        })

        res.status(201).json(message)
    } catch (error) {
        console.error('Error creating message:', error)
        res.status(500).json({ error: "We couldn't send that. Please try again." })
    }
})

export default router