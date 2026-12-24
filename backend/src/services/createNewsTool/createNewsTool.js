import { tool } from 'ai'
import { z } from 'zod'
import { ENHANCED_TOOL_DESCRIPTION } from '../prompts/enhanced-system-prompt.js'

const PERIOD = { today: 'day', week: 'week', month: 'month' }

// Lets the chat look up news from the period someone asked about
export function createNewsTool(researchNews) {
  return tool({
    description: ENHANCED_TOOL_DESCRIPTION,
    inputSchema: z.object({
      query: z.string().describe('The news topic or question to research'),
      timeframe: z.enum(['today', 'week', 'month']).describe('How recent the news should be').default('week')
    }),
    execute: async ({ query, timeframe }) => {
      const { content } = await researchNews(`${query}. Only use news from the past ${PERIOD[timeframe]}.`)
      return content
    }
  })
}
