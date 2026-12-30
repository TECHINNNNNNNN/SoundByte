import { tool } from 'ai'
import { z } from 'zod'
import { WEEKDAYS } from '../../utils/weekdayIn/weekdayIn.js'
import { HOSTS, LANGUAGES, MOODS } from '../showStyles/showStyles.js'

// Lets the chat write down a new show. It has nothing to execute on purpose: the draft only goes to the page,
// and a show exists once the person has pressed Order.
export const draftShowTool = tool({
  description: 'Writes down a new show they want, for them to check and order. Always the whole show, also when only one thing changes.',
  // In the order it appears on the paper
  inputSchema: z.object({
    title: z.string().describe('A short name for the show, at most 5 words, in the language they write in, also when the show is in another one'),
    searchQuery: z.string().describe('What it is about, for a news search. One line of at most 15 words, without style, length or days'),
    mood: z.enum(MOODS).describe('news: several stories. friends: two friends, relaxed and funny, one story. spicy: one story with gossip and rude words'),
    language: z.enum(LANGUAGES).describe('The language they ask for, otherwise the language of the chat'),
    hosts: z.enum(Object.keys(HOSTS)).describe('street is rough and laid-back, and only speaks Thai. Otherwise classic'),
    frequency: z.enum(['daily', 'weekly', 'monthly']),
    weekday: z.enum(WEEKDAYS).nullable().describe('Only for a weekly show, when they name a day'),
    time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).nullable()
      .describe('Like 07:00, on their own clock. 09:00 when they name a day but no time. Null when they name neither: then the first one comes right away'),
    audioLength: z.literal([2, 5, 10]).describe('Minutes. 2 for a short one, 10 for a long one, 5 if they say nothing')
  })
})
