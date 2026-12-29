import { useCallback, useEffect, useState } from 'react'
import aiService from '../../services/ai.service'
import conversationService, { type Conversation, type Message } from '../../services/conversation.service'
import { serverMessage } from '../../utils/serverMessage/serverMessage'

const TITLE = 80 // letters

// The chat you're having, and the ones before. It lives on the table, so an answer keeps coming when you put the
// paper back.
export function useTalk() {
  const [talk, setTalk] = useState<Conversation | null>(null)
  const [answering, setAnswering] = useState<string[]>([]) // The chats that wait for an answer
  const [trouble, setTrouble] = useState<{ talkId: string; reason: string } | null>(null)
  const [earlier, setEarlier] = useState<Conversation[]>([])

  const lookBack = useCallback(async () => {
    const all = await conversationService.getConversations()
    setEarlier(all.filter(({ messages }) => messages.length > 0)) // Some were started and never used
  }, [])

  // So the names of your chats are already on the paper when you pick it up
  useEffect(() => {
    lookBack().catch(() => {}) // The paper asks again, and says what's wrong
  }, [lookBack])

  const throwAway = useCallback(async (talkId: string) => {
    await conversationService.deleteConversation(talkId)
    setEarlier((all) => all.filter(({ id }) => id !== talkId))
  }, [])

  const open = useCallback(async (talkId: string) => {
    setTrouble(null)
    try {
      setTalk(await conversationService.getConversation(talkId))
    } catch (error) {
      setTrouble({ talkId, reason: serverMessage(error) })
    }
  }, [])

  const say = useCallback(async (talkId: string, text: string) => {
    // Not if they opened the chat again meanwhile and it came with this message
    const add = (message: Message) =>
      setTalk((now) =>
        now?.id === talkId && !now.messages.some(({ id }) => id === message.id)
          ? { ...now, messages: [...now.messages, message] }
          : now,
      )

    setTrouble(null)
    setAnswering((all) => [...all, talkId])
    try {
      add(await conversationService.addMessage(talkId, text))
      const { messageId, content, audioUrl } = await aiService.sendMessage(talkId, text)
      add({
        id: messageId,
        conversationId: talkId,
        role: 'assistant',
        content,
        audioUrl: audioUrl ?? undefined,
        createdAt: new Date().toISOString(),
      })
    } catch (error) {
      console.error('Failed to get an answer:', error)
      setTrouble({ talkId, reason: serverMessage(error) })
    } finally {
      setAnswering((all) => all.filter((id) => id !== talkId))
    }
  }, [])

  // Starts a new chat, and gives back its id as soon as there is one
  const ask = useCallback(
    async (question: string) => {
      const started = await conversationService.createConversation(question.slice(0, TITLE))
      setTalk({ ...started, messages: [] })
      say(started.id, question)
      return started.id
    },
    [say],
  )

  return { talk, answering, trouble, earlier, lookBack, throwAway, open, say, ask }
}
