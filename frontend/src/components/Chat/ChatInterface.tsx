import { useState, useEffect, useRef } from 'react'
import { useParams } from 'react-router-dom'
import conversationService, { type Conversation, type Message } from '../../services/conversation.service'
import aiService from '../../services/ai.service'
import type { AxiosError } from '../../services/api'
import MessageList from './MessageList'
import MessageInput from './MessageInput'
import toast from 'react-hot-toast'
import SoundByteLoader from '../SoundByteLoader'
import AssistantStatus from './AssistantStatus'
import useProgressStatus from '../../hooks/useProgressStatus'

const ChatInterface = () => {
    const { conversationId } = useParams<{ conversationId: string }>()
    const [conversation, setConversation] = useState<Conversation | null>(null)
    const [messages, setMessages] = useState<Message[]>([])
    const [loading, setLoading] = useState(false)
    const [sending, setSending] = useState(false)
    const { text: aiStatus, start: startStatus, finish: finishStatus, fail: failStatus, reset: resetStatus } = useProgressStatus()
    const messagesEndRef = useRef<HTMLDivElement>(null)

    useEffect(() => {
        if (!conversationId) return

        const loadConversation = async () => {
            try {
                setLoading(true)
                const data = await conversationService.getConversation(conversationId)
                setConversation(data)
                setMessages(data.messages || [])
            } catch (error) {
                console.error('Failed to load conversation:', error)
                toast.error('Failed to load conversation')
            } finally {
                setLoading(false)
            }
        }
        loadConversation()
    }, [conversationId])

    useEffect(() => {
        scrollToBottom()
    }, [messages])

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
    }

    const handleSendMessage = async (content: string) => {
        if (!conversationId || content.trim() === '' || sending) return

        try {
            setSending(true)

            const userMessage = await conversationService.addMessage(conversationId, content, 'user')
            setMessages(prev => [...prev, userMessage])


            startStatus()

            const aiResponse = await aiService.sendMessage(conversationId, content)

            finishStatus()
            const assistantMessage: Message = {
                id: aiResponse.messageId,
                conversationId,
                role: 'assistant',
                content: aiResponse.content,
                audioUrl: aiResponse.audioUrl || undefined,
                createdAt: new Date().toISOString()
            }
            setMessages(prev => [...prev, assistantMessage])
        } catch (error) {
            console.error('Failed to send message:', error)
            const response = (error as AxiosError).response
            const errorMsg = response?.data?.error
            // A 403 means they're out of tokens, and the server says so in its own words
            if (response?.status === 403 && errorMsg) {
                failStatus(errorMsg)
                toast.error(errorMsg)
            } else {
                failStatus('Something went wrong. Please try again.')
                toast.error('Failed to send message. Please try again.')
            }
        } finally {
            setSending(false)
            resetStatus()
        }
    }

    if (loading) {
        return (
            <div className="h-full flex items-center justify-center">
                <SoundByteLoader size="medium" message="Loading conversation..." />
            </div>
        )
    }

    if (!conversation) {
        return (
            <div className="h-full flex items-center justify-center">
                <div className="text-center">
                    <h2 className="text-2xl font-semibold text-gray-700 mb-2">
                        Welcome to SoundByte
                    </h2>
                    <p className="text-gray-500">
                        Select a conversation or create a new one to get started
                    </p>
                </div>
            </div>
        )
    }

    return (
        <div className="h-full flex flex-col">

            {/* Messages Area */}
            <div className="flex-1 overflow-y-auto">
                <MessageList messages={messages} />
                <AssistantStatus text={aiStatus} />
                <div ref={messagesEndRef} />
            </div>

            {/* Input Area */}
            <div className="bg-white">
                <MessageInput
                    onSendMessage={handleSendMessage}
                    disabled={sending}
                    placeholder={sending ? "Sending..." : "Ask about any news topic..."}
                />
            </div>
        </div>
    )
}

export default ChatInterface