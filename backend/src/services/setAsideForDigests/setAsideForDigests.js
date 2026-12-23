// How many tokens to set aside for a month of episodes, from what each digest costs a month.
// One that doesn't fit gets nothing, the same rule as when a digest is created.
export function setAsideForDigests(monthlyCosts, limit) {
  let total = 0
  for (const cost of monthlyCosts) {
    if (total + cost <= limit) total += cost
  }
  return total
}
