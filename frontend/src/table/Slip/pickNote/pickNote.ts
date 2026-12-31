import type { Digest } from '../../../services/digest.service'

export interface Note {
  text: string
  /** For a phone, where the slip has room for one line of it. */
  short: string
  act?: string
  does?: 'look again' | 'show why' | 'send link' | 'open account'
}

interface Now {
  cantLoad: boolean
  cantPlay: boolean
  episodeFailed: boolean
  emailConfirmed: boolean
  cardDeclined: boolean
  hasPro: boolean
  shows: Pick<Digest, 'isActive' | 'outOfTokensUntil'>[]
}

const date = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })

// What the slip under the telephone says. It's only there when something needs you, and it says one thing at a time.
export function pickNote(now: Now): Note | null {
  if (now.cantLoad) {
    return { text: "We couldn't get your shows", short: "Can't get your shows", act: 'Try again', does: 'look again' }
  }
  if (now.cantPlay) {
    return { text: "That episode won't play right now. Try again in a bit", short: "It won't play right now" }
  }
  if (now.episodeFailed) {
    return { text: "An episode didn't work out", short: "An episode didn't work", act: 'See why', does: 'show why' }
  }
  if (!now.emailConfirmed) {
    return {
      text: 'Confirm your email to get your shows',
      short: 'Confirm your email',
      act: 'Send a new link',
      does: 'send link',
    }
  }
  if (now.cardDeclined) {
    return {
      text: `Your card didn't go through${now.hasPro ? '' : ', so Pro is off'}`,
      short: "Your card didn't work",
      act: 'Update card',
      does: 'open account',
    }
  }

  const waiting = now.shows.flatMap(({ outOfTokensUntil }) => outOfTokensUntil ?? []).sort()
  if (waiting.length === 0) return null

  const all = waiting.length === now.shows.filter(({ isActive }) => isActive).length
  const goOn = date(waiting[0])
  const note = {
    text: all ? `Nothing left this month. Shows go on ${goOn}` : `Not enough left for all your shows until ${goOn}`,
    short: all ? 'Nothing left this month' : 'Not enough for all shows',
  }
  // Someone on Pro can only wait
  return now.hasPro ? note : { ...note, act: 'Get more', does: 'open account' }
}
