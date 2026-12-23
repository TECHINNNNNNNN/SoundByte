import { useAuth } from '../context/AuthContext'
import { Link, useLocation } from 'react-router-dom'
import { useEffect } from 'react'
import SoundByteIcon from '../components/SoundByteIcon'
import GradientMesh from '../components/GradientMesh'
import { useSubscription } from '../hooks/useSubscription'
import type { AxiosError } from '../services/api'
import { createCheckoutSession, createPortalSession } from '../services/stripe'
import toast from 'react-hot-toast'
import SoundByteLoader from '../components/SoundByteLoader'

const Profile = () => {
  const { user } = useAuth()
  const location = useLocation()
  const {
    isLoading,
    hasSubscription,
    paymentFailed,
    remainingTokens,
    tokenLimit,
    tokensUsed,
    tokensAllocated,
    percentageUsed,
    periodStart,
    periodEnd,
    refetch
  } = useSubscription()

  // Refresh subscription data when returning from payment
  useEffect(() => {
    // Check if we're coming back from a successful payment
    const params = new URLSearchParams(location.search)
    if (params.get('payment') === 'success' || params.get('session_id')) {
      // Wait a moment for webhooks to process, then refresh
      refetch()
    }
  }, [location])

  const handleUpgrade = async () => {
    try {
      toast.loading('Redirecting to checkout...', { duration: 2000 })
      const checkoutUrl = await createCheckoutSession()
      window.location.href = checkoutUrl
    } catch (error) {
      console.error('Failed to create checkout session:', error)
      toast.error((error as AxiosError).response?.data?.message || 'Failed to start checkout. Please try again.')
      // They may already have a plan that this page doesn't show yet
      refetch()
    }
  }

  const handleManageSubscription = async () => {
    try {
      toast.loading('Opening subscription portal...', { duration: 2000 })
      const portalUrl = await createPortalSession()
      window.location.href = portalUrl
    } catch (error) {
      console.error('Failed to create portal session:', error)
      toast.error('Failed to open subscription management. Please try again.')
    }
  }

  return (
    <div className="min-h-screen relative">
      <GradientMesh />
      {/* Navigation */}
      <nav className="">
        <div className="container mx-auto px-16">
          <div className="flex justify-between items-center">
            <Link to="/dashboard">
              <SoundByteIcon size={100} animated={true} />
            </Link>
            <Link
              to="/dashboard"
              className="text-gray-600 bg-pink-100 px-4 py-2 rounded-xl hover:shadow-glow hover:scale-[1.02] transform cursor-pointer transition"
            >
              Back to Dashboard
            </Link>
          </div>
        </div>
      </nav>

      {/* Profile Content */}
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-2xl mx-auto">
          <div className="relative z-10 rounded-2xl bg-white border border-white/20 ring-1 ring-white/10 shadow-soft p-8 card-hover">
            <div className="absolute top-4 right-4 flex items-center gap-2 select-none">
              <span className="w-3 h-3 rounded-full bg-[#ff5f56] ring-1 ring-white/40" aria-hidden="true"></span>
              <span className="w-3 h-3 rounded-full bg-[#ffbd2e] ring-1 ring-white/40" aria-hidden="true"></span>
              <span className="w-3 h-3 rounded-full bg-[#27c93f] ring-1 ring-white/40" aria-hidden="true"></span>
            </div>
            <h2 className="text-2xl font-semibold mb-6">Your Profile</h2>

            <div className="flex items-center mb-6">
              <div className="w-20 h-20 bg-blue-500 rounded-full flex items-center justify-center text-white text-2xl font-bold">
                {user?.name?.[0]?.toUpperCase() || user?.email?.[0]?.toUpperCase()}
              </div>
              <div className="ml-4">
                <h3 className="text-xl font-semibold">{user?.name || 'User'}</h3>
                <p className="text-gray-600">{user?.email}</p>
              </div>
            </div>

            {/* Profile Details */}
            <div className="space-y-4">
              <div className="border-t pt-4 border-gray-200">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Name
                </label>
                <p className="text-gray-800">{user?.name || 'Not set'}</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Email
                </label>
                <p className="text-gray-800">{user?.email}</p>
              </div>
            </div>

            {/* Subscription Section */}
            <div className="mt-6 pt-6 border-t border-white/20">
              <h3 className="text-lg font-semibold mb-4">Subscription</h3>

              {isLoading ? (
                <div className="flex justify-center py-8">
                  <SoundByteLoader size="small" message="Loading subscription..." />
                </div>
              ) : (
                <div className="space-y-4">
                  {paymentFailed && (
                    <div role="alert" className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl">
                      Your last payment didn't go through. Update your card to get Pro back: on the next
                      page, open SoundByte Pro and choose "Update payment method".
                    </div>
                  )}

                  {/* Subscription Status */}
                  <div className="flex justify-between items-center">
                    <span className="text-gray-700">Status:</span>
                    <span className={`font-semibold ${hasSubscription ? 'text-green-600' : 'text-gray-600'}`}>
                      {hasSubscription ? 'Pro (Active)' : 'Free'}
                    </span>
                  </div>

                  {/* Billing Period */}
                  {periodStart && periodEnd && (
                    <div className="flex justify-between items-center text-sm">
                      <span className="text-gray-600">Billing Period:</span>
                      <span className="text-gray-800 font-medium">
                        {new Date(periodStart).toLocaleDateString()} - {new Date(periodEnd).toLocaleDateString()}
                      </span>
                    </div>
                  )}

                  {/* Token Usage Breakdown */}
                  <div>
                    <div className="flex justify-between items-center mb-3">
                      <span className="text-gray-700 font-semibold">Token Usage:</span>
                      <span className="text-sm text-gray-600">
                        {tokenLimit - remainingTokens} / {tokenLimit} tokens
                      </span>
                    </div>

                    {/* Detailed breakdown */}
                    <div className="space-y-1 mb-3 text-sm">
                      <div className="flex justify-between text-gray-600">
                        <span>• Consumed (chat + digests):</span>
                        <span className="font-medium">{tokensUsed.toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between text-gray-600">
                        <span>• Reserved (for digests):</span>
                        <span className="font-medium">{tokensAllocated.toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between text-green-600">
                        <span>• Available:</span>
                        <span className="font-semibold">{remainingTokens.toLocaleString()}</span>
                      </div>
                    </div>

                    {/* Progress Bar */}
                    <div className="w-full bg-gray-200 rounded-full h-3 overflow-hidden">
                      <div className="h-full flex">
                        {/* Consumed tokens (blue) */}
                        <div
                          className="bg-blue-500"
                          style={{ width: `${Math.min((tokensUsed / tokenLimit) * 100, 100)}%` }}
                          title={`Consumed: ${tokensUsed}`}
                        />
                        {/* Allocated tokens (yellow) */}
                        <div
                          className="bg-yellow-500"
                          style={{ width: `${Math.min((tokensAllocated / tokenLimit) * 100, 100)}%` }}
                          title={`Reserved: ${tokensAllocated}`}
                        />
                      </div>
                    </div>

                    <div className="flex gap-3 mt-2 text-xs">
                      <div className="flex items-center gap-1">
                        <div className="w-3 h-3 bg-blue-500 rounded"></div>
                        <span className="text-gray-600">Consumed</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <div className="w-3 h-3 bg-yellow-500 rounded"></div>
                        <span className="text-gray-600">Reserved</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <div className="w-3 h-3 bg-gray-200 rounded"></div>
                        <span className="text-gray-600">Available</span>
                      </div>
                    </div>

                    {percentageUsed > 80 && (
                      <p className="text-sm text-red-600 mt-2 font-medium">
                        ⚠️ Warning: You've used {percentageUsed.toFixed(0)}% of your tokens
                      </p>
                    )}
                  </div>

                  {/* Action Button */}
                  <div className="pt-4">
                    {hasSubscription || paymentFailed ? (
                      <button
                        onClick={handleManageSubscription}
                        className="bg-gray-600 text-white px-4 py-2 rounded-xl hover:shadow-glow hover:scale-[1.02] transform cursor-pointer transition"
                      >
                        {paymentFailed ? 'Update card' : 'Manage Subscription'}
                      </button>
                    ) : (
                      <button
                        onClick={handleUpgrade}
                        className="bg-pink-600 text-white px-4 py-2 rounded-xl hover:shadow-glow hover:scale-[1.02] transform cursor-pointer transition"
                      >
                        Upgrade to Pro ($19.99/month)
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Actions */}
            <div className="mt-6 pt-6 border-t border-white/20">
              <button className="bg-gray-500 text-white px-4 py-2 rounded-xl hover:shadow-glow hover:scale-[1.02] transform cursor-pointer transition">
                Edit Profile
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Profile