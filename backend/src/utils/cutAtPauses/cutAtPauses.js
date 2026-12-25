import { soundLevels, RATE, STEP } from '../soundLevels/soundLevels.js'

const count = (text, letters) => (text.match(letters) ?? []).length

// About how many seconds a line takes to say. Thai is counted without its tone marks.
function secondsToSay({ text, style = '' }) {
  const words = text.replace(/<[^>]*>/g, '')
  const seconds = count(words, /[\u0E01-\u0E30\u0E32\u0E33\u0E40-\u0E46]/g) / 9 + count(words, /[a-z]/gi) / 14 + count(words, /\d/g) / 3
  return 0.6 + (/slow|quiet/.test(style) ? seconds * 1.8 : seconds)
}

// Places where it could be cut: the middle of every pause, and both ends
function findPauses(sound) {
  const levels = soundLevels(sound)
  const loud = [...levels].sort((a, b) => a - b)[Math.floor(levels.length * 0.95)]
  const heard = levels.map(level => level > loud - 32)
  const first = heard.indexOf(true), last = heard.lastIndexOf(true) + 1

  const pauses = [{ at: first, long: 0 }]
  let quiet = 0
  for (let i = first; i < last; i++) {
    if (!heard[i]) quiet++
    else {
      if (quiet >= 12) pauses.push({ at: i - quiet / 2, long: quiet * STEP / RATE })
      quiet = 0
    }
  }
  return [...pauses, { at: last, long: 0 }]
}

// Cuts one long recording into its lines. It knows roughly how long each line should take, so it
// tries every way to cut and keeps the one with the best lengths and the longest pauses.
export function cutAtPauses(sound, lines) {
  const pauses = findPauses(sound), seconds = pause => pause.at * STEP / RATE
  const guess = lines.map(secondsToSay)
  const speed = (seconds(pauses.at(-1)) - seconds(pauses[0])) / guess.reduce((a, b) => a + b, 0)

  // best[n][p] is the best way to end line n at pause p, and where that line starts
  const best = [pauses.map((_, p) => ({ cost: p === 0 ? 0 : Infinity }))]
  for (let n = 1; n <= lines.length; n++) {
    best[n] = pauses.map((end, p) => {
      let choice = { cost: Infinity }
      for (let from = n - 1; from < p; from++) {
        const off = Math.log((seconds(end) - seconds(pauses[from])) / (guess[n - 1] * speed))
        const cost = best[n - 1][from].cost + 4 * off ** 2 - 2 * Math.min(end.long, 1.5)
        if (cost < choice.cost) choice = { cost, from, off }
      }
      return choice
    })
  }

  const parts = []
  for (let n = lines.length, p = pauses.length - 1; n > 0; n--) {
    const { from, off } = best[n][p]
    if (from === undefined || Math.abs(off) > 1) throw new Error("Can't tell the lines in this recording apart")
    parts.unshift(sound.slice(Math.round(pauses[from].at * STEP), Math.round(pauses[p].at * STEP)))
    p = from
  }
  return parts
}
