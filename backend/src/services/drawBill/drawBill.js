import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { buffer, text } from 'node:stream/consumers'
import { fileURLToPath } from 'node:url'

const PAINTER = fileURLToPath(new URL('./painter.js', import.meta.url))
const TEN_SECONDS = 10 * 1000

// Draws the bill of a show and returns the picture. A separate program does the painting. It
// needs about 240 MB for a moment, and this way the server gets all of that back, and keeps
// running if the painting ever crashes.
export async function drawBill(bill, { program = PAINTER, limit = TEN_SECONDS } = {}) {
  const painter = spawn(process.execPath, [program], {
    env: {}, // It doesn't need our keys, so it doesn't get them
    timeout: limit,
    killSignal: 'SIGKILL'
  })
  painter.stdin.on('error', () => {}) // It stopped before it read the bill. How it ended says why.
  painter.stdin.end(JSON.stringify(bill))

  const [picture, problem, [code, signal]] = await Promise.all([
    buffer(painter.stdout),
    text(painter.stderr),
    once(painter, 'close')
  ])
  if (code !== 0) throw new Error(`The painter stopped (${signal ?? code}). ${problem.trim()}`)
  return picture
}
