import type { EpisodeProgress as Progress } from '../services/digest.service'

const STEPS = ['Finding the news', 'Writing the script', 'Recording the voices']

// Rounded, because it's an estimate
function timeText(seconds: number) {
  if (seconds < 5) return 'Almost there'
  if (seconds <= 50) return `About ${Math.ceil(seconds / 5) * 5} seconds left`
  if (seconds < 90) return 'About a minute left'
  return `About ${Math.round(seconds / 60)} minutes left`
}

// Shows how far an episode is while it's being made
const EpisodeProgress = ({ progress }: { progress: Progress }) => {
  const { step, secondsLeft, percent } = progress

  return (
    <div className="mt-4 px-3 py-3 text-sm text-purple-900 bg-purple-50 border border-purple-100 rounded-xl">
      <p className="font-semibold">
        {step === 0 ? 'Your episode is about to start' : `Step ${step} of 3: ${STEPS[step - 1]}`}
      </p>
      <div
        role="progressbar"
        aria-label="Making your episode"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        className="mt-2 h-2 bg-purple-100 rounded-full overflow-hidden"
      >
        <div
          className="h-full bg-gradient-to-r from-purple-600 to-pink-600 rounded-full transition-all duration-1000"
          style={{ width: `${Math.max(percent, 3)}%` }}
        />
      </div>
      {secondsLeft !== null && <p className="mt-2 text-purple-700">{timeText(secondsLeft)}</p>}
    </div>
  )
}

export default EpisodeProgress
