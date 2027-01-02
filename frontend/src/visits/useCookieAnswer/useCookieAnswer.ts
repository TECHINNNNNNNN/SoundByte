import { useSyncExternalStore } from 'react'
import { cookieAnswer, onAnswer } from '../cookieAnswer/cookieAnswer'

// Whether Google may count them. It changes as soon as they answer, in any tab.
export const useCookieAnswer = () => useSyncExternalStore(onAnswer, cookieAnswer)
