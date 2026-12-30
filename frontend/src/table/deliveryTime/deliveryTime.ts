import type { Digest } from '../../services/digest.service'

type DeliveryTime = Pick<Digest, 'preferredHour' | 'preferredMinute'>

const twoDigits = (number: number) => String(number).padStart(2, '0')

// "07:05", the way a time box writes it
export const toClock = ({ preferredHour, preferredMinute }: DeliveryTime) =>
  `${twoDigits(preferredHour)}:${twoDigits(preferredMinute)}`

// And back again
export function fromClock(clock: string): DeliveryTime {
  const [preferredHour, preferredMinute] = clock.split(':').map(Number)
  return { preferredHour, preferredMinute }
}
