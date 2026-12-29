import { useCallback } from 'react'
import { useNavigate, type To } from 'react-router-dom'
import { createCheckoutSession } from '../../services/stripe'
import { wantsPro } from '../../utils/proWish/proWish'
import { serverMessage } from '../../utils/serverMessage/serverMessage'

// Where people go once they're logged in: on to the payment page if they came for Pro, otherwise to `usual`.
// It takes the place of the page they're on, so Back doesn't bring them to a form they already sent.
export function useEnter() {
  const navigate = useNavigate()

  return useCallback(
    async (search: string, usual: To = '/dashboard') => {
      if (!wantsPro(search)) return navigate(usual, { replace: true })

      try {
        window.location.replace(await createCheckoutSession())
      } catch (error) {
        // To their account, which says what went wrong. It can be that they already have a plan.
        navigate('/profile', { replace: true, state: { trouble: serverMessage(error) } })
      }
    },
    [navigate],
  )
}
