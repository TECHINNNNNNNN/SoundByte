import { useCallback, useEffect, useState } from 'react'
import { getSubscriptionStatus, getUsageStats } from '../../services/stripe'

type Plan = Awaited<ReturnType<typeof getSubscriptionStatus>> & Awaited<ReturnType<typeof getUsageStats>>

// Someone's plan and how much of this month they've used
export function usePlan(isLoggedIn: boolean) {
  const [plan, setPlan] = useState<Plan | null>(null) // Null until we've had an answer
  const [cantLoad, setCantLoad] = useState(false)

  const lookUp = useCallback(async () => {
    try {
      const [status, usage] = await Promise.all([getSubscriptionStatus(), getUsageStats()])
      setPlan({ ...status, ...usage })
      setCantLoad(false)
    } catch (error) {
      console.error('Failed to fetch the plan:', error)
      setCantLoad(true)
    }
  }, [])

  useEffect(() => {
    if (isLoggedIn) lookUp()
  }, [isLoggedIn, lookUp])

  return { plan, cantLoad, lookUp }
}
