import { todayLine } from '../todayLine/todayLine.js'

// Tells the news step what day and time it is, so it can tell planned events from past ones
export function nowLine(now) {
  return `${todayLine(now)} The time is ${now.toISOString().slice(11, 16)} UTC.`
}
