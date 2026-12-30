import { weekdayIn } from '../../utils/weekdayIn/weekdayIn.js'

const twoDigits = number => String(number).padStart(2, '0')

// A show from the database in the words the chat uses, with only what a person can change
export const asWritten = show => ({
  title: show.title,
  searchQuery: show.searchQuery,
  mood: show.mood,
  language: show.language,
  hosts: show.hosts,
  frequency: show.frequency,
  weekday: show.frequency === 'weekly' && show.nextGenerationAt
    ? weekdayIn(show.nextGenerationAt, show.timezone)
    : null,
  time: `${twoDigits(show.preferredHour)}:${twoDigits(show.preferredMinute)}`,
  audioLength: show.audioLength,
  isActive: show.isActive
})
