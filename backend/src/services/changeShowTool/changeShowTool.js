import { tool } from 'ai'
import { z } from 'zod'
import { draftShowTool } from '../draftShowTool/draftShowTool.js'

const { weekday, time, ...choices } = draftShowTool.inputSchema.shape
const orNull = Object.fromEntries(Object.entries(choices).map(([name, field]) => [name, field.nullable()]))

// Lets the chat write down a change to a show on their table. It only fills in what's different, so it can't change
// something else by accident. Like a new show, it has nothing to execute: the change is made when they save it.
export const changeShowTool = tool({
  description: "Writes down a change to one show that is already on their table, for them to check and save. Not for throwing a show away. Null for everything they didn't mention.",
  inputSchema: z.object({
    show: z.number().int().describe('Its number on their table'),
    startOver: z.boolean().describe('Is the change you wrote down before off the table? true when they don\'t want it anymore ("actually no", "no, just make it shorter", "forget that"), false when this comes on top of it ("and at 8") or corrects one part ("no, 9")'),
    ...orNull,
    weekday: weekday.describe('Only for a weekly show, when they want it on another day'),
    time: time.describe('Like 07:00, on their own clock'),
    isActive: z.boolean().nullable().describe('false pauses the show, true starts it again')
  })
})
