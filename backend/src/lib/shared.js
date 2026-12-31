import { redis } from './redis.js'
import { busyMarks } from '../services/busyMarks/busyMarks.js'
import { episodesInProgress } from '../services/episodesInProgress/episodesInProgress.js'

// Who and what is busy, on any server
export const busy = busyMarks(redis)
export const inProgress = episodesInProgress(redis, busy)
