import api from './api'
import type { Draft, ShowChange } from './digest.service'

export interface Conversation {
  id: string
  title: string
  userId: string
  messages: Message[]
  createdAt: string
  updatedAt: string
}

export interface Message {
  id: string
  conversationId: string
  role: 'user' | 'assistant'
  content: string
  audioUrl?: string
  audioDuration?: number
  metadata?: { draft?: Draft | ShowChange } | null
  createdAt: string
}

class ConversationService {
  // Get all conversations for the current user
  async getConversations(): Promise<Conversation[]> {
    try {
      const response = await api.get<Conversation[]>('/conversations')
      return response.data
    } catch (error) {
      console.error('Error fetching conversations:', error)
      throw error
    }
  }

  // Get a single conversation with messages
  async getConversation(id: string): Promise<Conversation> {
    try {
      const response = await api.get<Conversation>(`/conversations/${id}`)
      return response.data
    } catch (error) {
      console.error('Error fetching conversation:', error)
      throw error
    }
  }

  // Create a new conversation
  async createConversation(title: string): Promise<Conversation> {
    try {
      const response = await api.post<Conversation>('/conversations', { title })
      return response.data
    } catch (error) {
      console.error('Error creating conversation:', error)
      throw error
    }
  }

  // Delete a conversation
  async deleteConversation(id: string): Promise<void> {
    try {
      await api.delete(`/conversations/${id}`)
    } catch (error) {
      console.error('Error deleting conversation:', error)
      throw error
    }
  }
}

export default new ConversationService()