// Picks the digests that get tokens set aside: the ones whose whole month fits the limit,
// oldest first. It goes by the whole month and not by what's left of it, or a digest that's
// too big for the plan would suddenly fit in the last week.
export function digestsThatFit(costs, limit) {
  let total = 0
  return costs.filter(({ month }) => {
    if (total + month > limit) return false
    total += month
    return true
  })
}
