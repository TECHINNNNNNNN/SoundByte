import { fromClock } from '../../../../deliveryTime/deliveryTime.ts'
import type { Written } from '../../onPaper/onPaper'

// Turns a change on the paper into the same request that the form sends
export const toChange = ({ time, ...rest }: Written) => ({ ...rest, ...(time && fromClock(time)) })
