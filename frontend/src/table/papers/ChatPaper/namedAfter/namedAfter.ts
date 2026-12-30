import type { Conversation, Message } from '../../../../services/conversation.service'

type Named = Pick<Conversation, 'title'> & { messages: Pick<Message, 'id' | 'role' | 'content'>[] }

// The first question, if the chat is named after it. The name only has the start of a long one.
export function namedAfter({ title, messages }: Named) {
  const [first] = messages
  if (first?.role !== 'user') return null
  const text = first.content.trim()
  return text.startsWith(title) ? { id: first.id, text } : null
}
