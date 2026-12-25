import { RATE } from '../soundLevels/soundLevels.js'

const loudness = sound => 10 * Math.log10(sound.reduce((sum, x) => sum + x * x, 0) / sound.length || 1e-9)

// When someone's next line starts much louder than their last one ended, it sounds like a jump.
// So it starts softer and grows for a second and a half.
function growInto(sound, before) {
  const edge = Math.round(1.2 * RATE), jump = loudness(sound.subarray(0, edge)) - loudness(before.subarray(-edge))
  const softer = Math.min(4, jump - 2.5)
  if (softer <= 0) return sound

  const long = Math.min(sound.length, 1.5 * RATE)
  return sound.map((x, i) => i < long ? x * 10 ** (-softer * (1 - i / long) / 20) : x)
}

// Puts the lines of a conversation one after another, with a short breath in between
export function joinLines(lines) {
  const parts = lines.flatMap(({ speaker, sound }, i) => {
    const before = lines[i - 1]
    if (!before) return [sound]

    const goesOn = before.speaker === speaker
    const pause = new Float32Array(Math.round((goesOn ? 0.4 : 0.3) * RATE))
    return [pause, goesOn ? growInto(sound, before.sound) : sound]
  })
  parts.push(new Float32Array(0.8 * RATE))

  const whole = new Float32Array(parts.reduce((sum, part) => sum + part.length, 0))
  let at = 0
  for (const part of parts) {
    whole.set(part, at)
    at += part.length
  }
  return whole
}
