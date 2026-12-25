import { soundLevels, RATE, STEP } from '../soundLevels/soundLevels.js'

const FADE = RATE / 200 // 5 milliseconds, so a cut doesn't click
const APART = RATE / STEP / 2 // Half a second
const BREATH = 18 // How many decibels below the voice a breath is

// Bends the loudest peaks instead of cutting them off
const soften = x => Math.abs(x) <= 0.8 ? x : Math.sign(x) * (0.8 + 0.18 * Math.tanh((Math.abs(x) - 0.8) / 0.18))

// Finds where the words start and end. A breath on its own before or after them doesn't count.
function findWords(levels, loudest) {
  const sounds = []
  levels.forEach((level, i) => {
    if (level <= loudest - 35) return
    const last = sounds.at(-1)
    if (last && i - last.end <= APART) {
      last.end = i
      last.loudest = Math.max(last.loudest, level)
    } else sounds.push({ start: i, end: i, loudest: level })
  })
  const words = sounds.filter(sound => sound.loudest > loudest - BREATH)
  return { first: words[0].start, last: words.at(-1).end }
}

// Cuts the silence off both ends of a line and brings it to one loudness (in decibels),
// so lines recorded apart sound like one conversation
export function tidySound(sound, loudness) {
  const levels = soundLevels(sound), loudest = Math.max(...levels)
  if (!(loudest > -60)) throw new Error('A line came back silent')

  const { first, last } = findWords(levels, loudest)
  const start = Math.max(0, first - 1) * STEP, end = (last + 3) * STEP

  const talking = levels.filter(level => level > loudest - 25)
  const average = 10 * Math.log10(talking.reduce((sum, level) => sum + 10 ** (level / 10), 0) / talking.length)
  const gain = 10 ** ((loudness - average) / 20)

  const line = sound.slice(start, end).map(x => soften(x * gain))
  for (let i = 0; i < Math.min(FADE, line.length / 2); i++) {
    line[i] *= i / FADE
    line[line.length - 1 - i] *= i / FADE
  }
  return line
}
