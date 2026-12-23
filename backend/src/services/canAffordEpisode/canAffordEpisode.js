// Whether someone can pay for a scheduled episode. Tokens set aside for this digest go
// first, and only the rest has to fit in what they have left.
export function canAffordEpisode(cost, setAside, remaining) {
  return cost - Math.min(cost, setAside) <= remaining
}
