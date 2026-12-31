import { alarm } from '../alarm/alarm.js'

// An alarm that every server has. Resetting it here resets it everywhere, or a show that's ordered on this
// server would wait for up to six hours when this server dies.
export function sharedAlarm({ tell, hear }, name, jobs) {
  const reset = alarm(jobs)
  hear(name, reset)
  return () => {
    tell(name)
    return reset()
  }
}
