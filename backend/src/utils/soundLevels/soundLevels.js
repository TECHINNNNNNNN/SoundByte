export const RATE = 24000 // Samples a second, which is what Google sends
export const STEP = RATE / 50 // Loudness is measured every 20 milliseconds

// How loud each step of a recording is, in decibels. 0 is the loudest possible.
export function soundLevels(sound) {
  const levels = []
  for (let start = 0; start + STEP <= sound.length; start += STEP) {
    let energy = 0
    for (let i = start; i < start + STEP; i++) energy += sound[i] ** 2
    levels.push(10 * Math.log10(energy / STEP || 1e-9))
  }
  return levels
}
