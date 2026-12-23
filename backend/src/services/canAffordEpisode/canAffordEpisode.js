import { paidFromReserved } from '../paidFromReserved/paidFromReserved.js'

// Whether someone can pay for a scheduled episode. Tokens set aside for their digests
// go first, and only the rest has to fit in what they have left.
export function canAffordEpisode(cost, reserved, remaining) {
  return cost - paidFromReserved(cost, reserved, true) <= remaining
}
