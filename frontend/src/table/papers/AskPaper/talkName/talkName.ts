import type { Conversation } from '../../../../services/conversation.service'
import { day } from '../../../when/when.ts'

// A chat is named after its first question. Old ones were all called "New Chat" with a date.
export function talkName({ title, createdAt }: Pick<Conversation, 'title' | 'createdAt'>, now = new Date()) {
  return title.startsWith('New Chat ') ? `A chat from ${day(new Date(createdAt), now)}` : title
}
