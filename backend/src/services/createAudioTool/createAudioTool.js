import { tool } from 'ai'
import { z } from 'zod'
import { AUDIO_GENERATION_TOOL_DESCRIPTION } from '../prompts/enhanced-system-prompt.js'

// Made fresh for every reply, so audio can only go to the message it was asked for.
export function createAudioTool(messageId, saveAudio) {
  return tool({
    description: AUDIO_GENERATION_TOOL_DESCRIPTION,
    inputSchema: z.object({
      content: z.string().describe('The EXACT dialogue to convert to audio. Must be in Host:/Guest: format with alternating speakers.')
    }),
    execute: async ({ content }) => {
      try {
        if (!content.includes('Host:') || !content.includes('Guest:')) {
          throw new Error('Content must be in Host:/Guest: dialogue format')
        }
        await saveAudio(messageId, content)
        return `I've created the audio podcast! You can listen to it now using the audio player below.`
      } catch (error) {
        console.error('❌ Audio generation failed:', error.message)
        return `Sorry, I couldn't generate the audio: ${error.message}`
      }
    }
  })
}
