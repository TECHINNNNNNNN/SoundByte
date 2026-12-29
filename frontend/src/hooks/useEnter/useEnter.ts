import { useCallback } from 'react'
import { useNavigate, type To } from 'react-router-dom'
import toast from 'react-hot-toast'
import type { AxiosError } from '../../services/api'
import { createCheckoutSession } from '../../services/stripe'
import { wantsPro } from '../../utils/proWish/proWish'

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
        // the server says so if they already have a plan
        const reason = (error as AxiosError).response?.data?.message
        toast.error(reason || "We couldn't open the payment page. You can upgrade here when you're ready.")
        navigate('/profile', { replace: true })
      }
    },
    [navigate],
  )
}
