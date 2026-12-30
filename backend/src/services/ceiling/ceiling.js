// The most someone can have used already and still get something. We go by this when they pay,
// and when we tell them whether their next episode is coming.
// `setAside` is what we kept for exactly this, and that's theirs to use, even when a long answer went a bit over
// the limit meanwhile. A tenth over is the end though: accounts on one inbox share a month, and each of them
// keeps tokens for its own shows.
export function ceiling({ limit, allocated }, price, setAside = 0) {
  if (setAside >= price) return limit + limit / 10 - price
  return limit - (allocated - setAside) - price
}
