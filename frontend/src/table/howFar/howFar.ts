import type { EpisodeProgress } from '../../services/digest.service'

const STEPS = ['About to start', 'Finding the news', 'Writing the script', 'Recording the voices']

// Rounded, because it's an estimate
function timeLeft(seconds: number) {
  if (seconds < 5) return 'almost there'
  if (seconds <= 50) return `${Math.ceil(seconds / 5) * 5} seconds left`
  if (seconds < 90) return 'about a minute left'
  return `${Math.round(seconds / 60)} minutes left`
}

// How far an episode is while it's being made: "Recording the voices, 2 minutes left"
export function howFar({ step, secondsLeft }: Pick<EpisodeProgress, 'step' | 'secondsLeft'>) {
  return secondsLeft === null ? STEPS[step] : `${STEPS[step]}, ${timeLeft(secondsLeft)}`
}
