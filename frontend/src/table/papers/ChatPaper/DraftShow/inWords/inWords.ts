import { FREQUENCIES, LANGUAGES, MOODS } from '../../../../../utils/showStyles/showStyles.ts'
import type { Written } from '../../onPaper/onPaper'

const capital = (word: string) => word[0].toUpperCase() + word.slice(1)

// The lines of a show on the paper. What isn't written yet is left out, so a line can be empty.
export function inWords(show: Written): string[] {
  const { mood, language, hosts, frequency, weekday, time, audioLength, isActive } = show
  const every = frequency === 'weekly' && weekday ? capital(weekday) : frequency && FREQUENCIES[frequency].name
  const isPlanned = every && time !== undefined // The day and the time come right after each other
  const inOneLine = (...parts: unknown[]) => parts.filter(Boolean).join(', ')
  return [
    inOneLine(mood && MOODS[mood].name, language && LANGUAGES[language].name, hosts === 'street' && 'street voices'),
    inOneLine(isPlanned && `Every ${every}${time ? ` at ${time}` : ''}`, audioLength && `${audioLength} minutes`),
    isActive === false ? 'Paused' : isPlanned && !time ? 'The first one right away' : '',
  ]
}
