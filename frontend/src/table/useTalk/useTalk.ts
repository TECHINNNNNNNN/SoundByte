import { useCallback, useEffect, useState } from 'react'
import { askAI } from '../../services/ai.service'
import conversationService, { type Conversation, type Message } from '../../services/conversation.service'
import { serverMessage } from '../../utils/serverMessage/serverMessage'
import { followAnswer, NoAnswer, type Coming } from './followAnswer/followAnswer'

const TITLE = 80 // letters

// The chat you're having, and the ones before. It lives on the table, so an answer keeps coming when you put the
// paper back.
export function useTalk(isLoggedIn: boolean) {
  const [talk, setTalk] = useState<Conversation | null>(null)
  const [coming, setComing] = useState<Record<string, Coming | undefined>>({}) // Per chat, the answer that's being written
  const [trouble, setTrouble] = useState<{ talkId: string; reason: string } | null>(null)
  const [earlier, setEarlier] = useState<Conversation[]>([])

  const lookBack = useCallback(async () => {
    const all = await conversationService.getConversations()
    setEarlier(all.filter(({ messages }) => messages.length > 0)) // Some were started and never used
  }, [])

  // So the names of your chats are already on the paper when you pick it up
  useEffect(() => {
    if (isLoggedIn) lookBack().catch(() => {}) // The paper asks again, and says what's wrong
  }, [isLoggedIn, lookBack])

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

  const say = useCallback(async (talkId: string, text: string, { wantsPodcast = false } = {}) => {
    const add = (role: Message['role'], said: Pick<Message, 'id' | 'content' | 'audioUrl'>) =>
      setTalk((now) => {
        if (now?.id !== talkId) return now
        const last = now.messages.at(-1)
        const isAskedAgain = role === 'user' && last?.role === 'user' && last.content === said.content
        // Or they opened the chat again meanwhile, and it came with this message
        if (isAskedAgain || now.messages.some(({ id }) => id === said.id)) return now
        const message = { ...said, role, conversationId: talkId, createdAt: new Date().toISOString() }
        return { ...now, messages: [...now.messages, message] }
      })
    const findSaved = async (id: string) =>
      (await conversationService.getConversation(talkId)).messages.find((message) => message.id === id)

    setTrouble(null)
    add('user', { id: `asked-${Date.now()}`, content: text })
    try {
      const answer = await followAnswer(askAI(talkId, text, wantsPodcast), findSaved, (now) =>
        setComing((all) => ({ ...all, [talkId]: now })),
      )
      add('assistant', answer)
    } catch (error) {
      console.error('Failed to get an answer:', error)
      setTrouble({ talkId, reason: error instanceof NoAnswer ? error.message : serverMessage(error) })
    } finally {
      setComing((all) => ({ ...all, [talkId]: undefined }))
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

  return { talk, coming, trouble, earlier, lookBack, throwAway, open, say, ask }
}
