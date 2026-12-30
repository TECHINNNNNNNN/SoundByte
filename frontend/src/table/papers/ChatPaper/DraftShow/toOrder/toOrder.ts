import type { CreateDigestDto, Draft } from '../../../../../services/digest.service'
import { fromClock } from '../../../../deliveryTime/deliveryTime.ts'

const NINE = '09:00' // What the server gets when they didn't pick a time. It isn't used then

// Turns what the chat wrote down into the same order that the form sends
export const toOrder = ({ time, ...choices }: Draft, timezone: string): CreateDigestDto => ({
  ...choices,
  ...fromClock(time ?? NINE),
  timezone,
  rightAway: time === null,
})
