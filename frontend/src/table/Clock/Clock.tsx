import { minutes } from '../minutes/minutes'
import { useTable } from '../TableContext/TableContext'
import { useClock } from '../useClock/useClock'

// How far the recording that's playing is: "1:05", or "1:05 of 5:12" with its length
export default function Clock({ withLength }: { withLength?: boolean }) {
  const { player } = useTable()
  const { seconds, length } = useClock(player.audio)
  return withLength && length > 0 ? `${minutes(seconds)} of ${minutes(length)}` : minutes(seconds)
}
