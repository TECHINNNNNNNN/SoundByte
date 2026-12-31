import { HEAD_START } from '../makeAt/makeAt.js'

// Whether it's time to make the planned episode, or past it. Then "Make one now" makes that one, and not an extra.
export const isDue = ({ nextGenerationAt }, now) => !nextGenerationAt || nextGenerationAt - HEAD_START <= now
