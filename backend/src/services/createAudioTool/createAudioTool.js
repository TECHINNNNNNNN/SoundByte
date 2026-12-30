import { tool } from 'ai'
import { z } from 'zod'

// In letters, about twice what 220 words need. A clip has one price, so nobody can talk it into a whole hour.
const LONGEST_SCRIPT = 3000

// Lets the chat make a podcast. Made fresh for every press on the button, so the audio can only go to that answer.
export function createAudioTool(saveAudio) {
  return tool({
    description: 'Makes a short podcast with two voices from what you just told them.',
    inputSchema: z.object({
      script: z.string().describe('The whole script, 150 to 220 words. Every line starts with "Host:" or "Guest:", and they take turns. The host asks, the guest explains. Spoken language, the same language as the chat, no links and no markdown. Only facts from this chat.')
    }),
    execute: async ({ script }) => {
      if (!script.includes('Host:') || !script.includes('Guest:')) {
        return "The podcast couldn't be made, because the script has no Host: and Guest: lines. Say that it didn't work and that they can press the button again."
      }
      if (script.length > LONGEST_SCRIPT) {
        return "The podcast couldn't be made, because the script is too long. Say that a podcast here is about a minute, and that they can press the button again."
      }
      try {
        await saveAudio(script)
        return "The podcast is ready, and the page shows a play button for it. Only say that it's ready, not where the button is."
      } catch (error) {
        console.error('❌ Audio generation failed:', error.message)
        return "The podcast couldn't be recorded. Say that it didn't work and that they can press the button again in a few minutes."
      }
    }
  })
}
