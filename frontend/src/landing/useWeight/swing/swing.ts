const MOST = 4 // degrees
const FAST = 1500 // pixels per second; scrolling faster than this doesn't pull harder
const SPRING = 57 // brings it back, about 1.2 swings a second
const AIR = 4.5 // slows it down, still again in about 2 seconds

const between = (low: number, value: number, high: number) => Math.min(Math.max(value, low), high)

// Where something that hangs on the page is a moment later: angle in degrees, speed in degrees per second.
export function swing(now: { angle: number; speed: number }, scrollSpeed: number, seconds: number) {
  const pull = 0.7 * MOST * between(-1, scrollSpeed / FAST, 1)
  const speed = now.speed + ((pull - now.angle) * SPRING - now.speed * AIR) * seconds
  const angle = between(-MOST, now.angle + speed * seconds, MOST)

  const still = pull === 0 && Math.abs(angle) < 0.02 && Math.abs(speed) < 0.2
  return still ? { angle: 0, speed: 0 } : { angle, speed }
}
