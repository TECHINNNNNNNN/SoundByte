import express from 'express'
import { prisma } from "../lib/db.js"
import { authenticateToken } from "../middleware/auth.js"
import { confirmedOnly } from "../middleware/confirmedOnly/confirmedOnly.js"
import { removeAudio } from "../services/s3.service.js"
import { notBlank } from "../services/notBlank/notBlank.js"

const router = express.Router()

const LONGEST_TITLE = 255 // The site only sends the start of the first question

// Get all conversations for the authenticated user
router.get('/', authenticateToken, async (req, res) => {
    try {
        const conversations = await prisma.conversation.findMany({
            where: {
                userId: req.user.id
            },
            orderBy: {
                updatedAt: 'desc'
            },
            include: {
                messages: {
                    where: notBlank,
                    take: 1,
                    orderBy: {
                        createdAt: 'desc'
                    }
                }
            }
        })

        res.json(conversations)
    } catch (error) {
        console.error('Error fetching conversations:', error)
        res.status(500).json({ error: "We couldn't get your earlier chats." })
    }
})

// create new conversation
router.post('/', authenticateToken, confirmedOnly, async (req, res) => {
    try {
        const { title } = req.body

        if (typeof title !== 'string' || title.trim() === '') {
            return res.status(400).json({ error: 'Title is required' })
        }

        const newConversation = await prisma.conversation.create({
            data: {
                title: title.trim().slice(0, LONGEST_TITLE),
                userId: req.user.id
            },
            include: {
                messages: true
            }
        })
        res.status(201).json(newConversation)
    } catch (error) {
        console.error('Error creating conversation:', error)
        res.status(500).json({ error: "We couldn't start this chat. Please try again." })
    }
})

// Get a single conversation with messages
router.get('/:id', authenticateToken, async (req, res) => {
    try {
        const { id } = req.params

        const conversation = await prisma.conversation.findFirst({
            where: {
                id,
                userId: req.user.id
            },
            include: {
                messages: {
                    where: notBlank,
                    orderBy: {
                        createdAt: 'asc'
                    }
                }
            }
        })

        if (!conversation) {
            return res.status(404).json({ error: "This chat isn't here anymore." })
        }

        res.json(conversation)
    } catch (error) {
        console.error('Error fetching conversation:', error)
        res.status(500).json({ error: "We couldn't get this chat. Please try again." })
    }
})


// Delete a conversation
router.delete('/:id', authenticateToken, async (req, res) => {
    try {
        const { id } = req.params
        // check if conversation belongs to this user
        const existing = await prisma.conversation.findFirst({
            where: {
                id,
                userId: req.user.id
            },
            include: { messages: { where: { audioUrl: { not: null } }, select: { audioUrl: true } } }
        })

        if (!existing) {
            return res.status(404).json({ error: "This chat isn't here anymore." })
        }

        await removeAudio(existing.messages.map(({ audioUrl }) => audioUrl))
        await prisma.conversation.delete({
            where: { id }
        })

        res.status(204).send()
    } catch (error) {
        console.error('Error deleting conversation:', error)
        res.status(500).json({ error: "We couldn't throw this chat away. Please try again." })
    }
})

export default router