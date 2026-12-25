import { soundLevels, RATE, STEP } from '../soundLevels/soundLevels.js'

const FADE = RATE / 200 // 5 milliseconds, so a cut doesn't click

// Bends the loudest peaks instead of cutting them off
const soften = x => Math.abs(x) <= 0.8 ? x : Math.sign(x) * (0.8 + 0.18 * Math.tanh((Math.abs(x) - 0.8) / 0.18))

// Cuts the silence off both ends of a line and brings it to one loudness (in decibels),
// so lines recorded apart sound like one conversation
export function tidySound(sound, loudness) {
  const levels = soundLevels(sound), loudest = Math.max(...levels)
  if (!(loudest > -60)) throw new Error('A line came back silent')

  const heard = levels.map(level => level > loudest - 35)
  const start = Math.max(0, heard.indexOf(true) - 1) * STEP, end = (heard.lastIndexOf(true) + 3) * STEP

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
