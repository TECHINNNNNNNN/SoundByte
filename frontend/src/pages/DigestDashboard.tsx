import { useState, useEffect, useRef, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import digestService, { type Digest, type CreateDigestDto } from '../services/digest.service'
import GradientMesh from '../components/GradientMesh'
import SoundByteIcon from '../components/SoundByteIcon'
import AudioPlayer from '../components/AudioPlayer'
import { z } from 'zod'
import toast from 'react-hot-toast'
import SoundByteLoader from '../components/SoundByteLoader'
import ConfirmEmailBanner from '../components/ConfirmEmailBanner'
import EpisodeProgress from '../components/EpisodeProgress'
import { useAuth } from '../context/AuthContext'
import ShowStyleFields from '../components/ShowStyleFields'
import { timeToLook } from '../utils/timeToLook/timeToLook'
import { startingLanguage } from '../utils/startingLanguage/startingLanguage'
import { styleName } from '../utils/showStyles/showStyles'

const createDigestSchema = z.object({
  title: z.string().trim().min(1, { message: 'Title is required' }).max(255, { message: 'Title must be less than 255 characters' }),
  searchQuery: z.string().trim().min(1, { message: 'Search query is required' }).max(255, { message: 'Search query must be less than 255 characters' }),
  frequency: z.enum(['daily', 'weekly', 'monthly']),
  audioLength: z
    .number()
    .int({ message: 'Audio length must be a whole number' })
    .refine((v) => [2, 5, 10].includes(v), {
      message: 'Audio length must be one of 2, 5, or 10 minutes'
    }),
  language: z.enum(['english', 'thai']),
  mood: z.enum(['news', 'friends', 'spicy']),
  hosts: z.enum(['classic', 'street']),
  timezone: z.string().min(1, { message: 'Timezone is required' }),
  rightAway: z.boolean(),
  preferredHour: z.number().min(0, { message: 'Preferred hour is required' }).max(23, { message: 'Preferred hour must be less than 24' }),
  preferredMinute: z.number().min(0).max(59)
})

function emptyForm(): CreateDigestDto {
  const { timeZone } = Intl.DateTimeFormat().resolvedOptions()
  return {
    title: '',
    searchQuery: '',
    frequency: 'weekly',
    audioLength: 5,
    language: startingLanguage(navigator.language, timeZone),
    mood: 'news',
    hosts: 'classic',
    timezone: timeZone,
    rightAway: true,
    preferredHour: 9,
    preferredMinute: 0
  }
}

// The API puts the reason in `error`, e.g. "Not enough tokens. This digest needs..."
function serverMessage(error: unknown): string | undefined {
  return (error as { response?: { data?: { error?: string } } })?.response?.data?.error
}

// Says how it went once an episode is no longer being made
function announce(before: Digest, now: Digest) {
  if (!before.progress || now.progress) return

  if ((now._count?.deliveries ?? 0) > (before._count?.deliveries ?? 0)) {
    toast.success(`Your "${now.title}" episode is ready!`)
  } else if (now.isActive && now.nextGenerationAt && !now.outOfTokensUntil) {
    const next = new Date(now.nextGenerationAt).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })
    toast.error(`We couldn't make your "${now.title}" episode. Next try: ${next}.`)
  }
}

export default function DigestDashboard() {
  const [digests, setDigests] = useState<Digest[]>([])
  const [showForm, setShowForm] = useState(false)
  const [loading, setLoading] = useState(true)
  const [generatingId, setGeneratingId] = useState<string | null>(null)
  const [formError, setFormError] = useState<{ [key: string]: string }>({})
  const navigate = useNavigate()
  const { user } = useAuth()

  const [formData, setFormData] = useState<CreateDigestDto>(emptyForm)

  const lastSeen = useRef<Digest[]>([])
  const lastLook = useRef(0)
  const clickedId = useRef<string | null>(null) // Generate Now has its own messages

  const show = useCallback((latest: Digest[]) => {
    latest.forEach((digest) => {
      const before = lastSeen.current.find(({ id }) => id === digest.id)
      if (before && digest.id !== clickedId.current) announce(before, digest)
    })
    lastSeen.current = latest
    lastLook.current = Date.now()
    setDigests(latest)
  }, [])

  const fetchDigests = useCallback(async () => {
    try {
      show(await digestService.getDigests())
    } catch (error) {
      console.error('Failed to fetch digests:', error)
      toast.error('Failed to load your digests. Please try again.')
    } finally {
      setLoading(false)
    }
  }, [show])

  useEffect(() => {
    fetchDigests()
  }, [fetchDigests])

  // Every 5 seconds, see if there may be news. The server is only asked when there is.
  useEffect(() => {
    const timer = setInterval(() => {
      if (!timeToLook(digests, lastLook.current, Date.now())) return
      digestService.getDigests().then(show).catch(() => {}) // Tries again in 5 seconds
    }, 5000)
    return () => clearInterval(timer)
  }, [digests, show])

  const createDigest = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      createDigestSchema.parse(formData)
      setFormError({})
      const created = await digestService.createDigest(formData)
      if (!created.nextGenerationAt) {
        toast.success("Digest created! Confirm your email and we'll make your first episode.")
      } else {
        toast.success(formData.rightAway
          ? "Digest created! We're making your first episode and will email it to you. 🎉"
          : 'Digest created successfully! 🎉')
      }
      setShowForm(false)
      setFormData(emptyForm())
      fetchDigests()
    } catch (error) {
      if (error instanceof z.ZodError) {
        const errors: { [key: string]: string } = {}
        error.issues.forEach((issue) => {
          const field = String(issue.path[0] ?? 'form')
          errors[field] = issue.message
        })
        setFormError(errors)
        toast.error('Please fix the form errors and try again.')
      } else {
        console.error('Failed to create digest:', error)
        toast.error(serverMessage(error) || 'Failed to create digest. Please try again.')
      }
    }
  }

  const deleteDigest = async (id: string) => {
    if (!confirm('Delete this digest?')) return
    try {
      await digestService.deleteDigest(id)
      toast.success('Digest deleted successfully')
      fetchDigests()
    } catch (error) {
      console.error('Failed to delete:', error)
      toast.error('Failed to delete digest. Please try again.')
    }
  }

  const toggleActive = async (digest: Digest) => {
    try {
      await digestService.updateDigest(digest.id, { isActive: !digest.isActive })
      toast.success(`Digest ${!digest.isActive ? 'activated' : 'paused'} successfully`)
      fetchDigests()
    } catch (error) {
      console.error('Failed to update:', error)
      toast.error('Failed to update digest status. Please try again.')
    }
  }

  const generateNow = async (digestId: string) => {
    try {
      setGeneratingId(digestId)
      clickedId.current = digestId
      setDigests((all) => all.map((digest) => digest.id === digestId
        ? { ...digest, progress: { step: 1, secondsLeft: null, percent: 0 } }
        : digest))
      const { emailed } = await digestService.generateDigest(digestId)

      // Refresh to show new delivery
      await fetchDigests()
      toast.success(emailed === false
        ? "Your episode is ready, but we couldn't email it. You can play it here."
        : 'Digest generated successfully! Audio has been sent to your email.')
    } catch (error) {
      console.error('Failed to generate:', error)
      toast.error(serverMessage(error) || 'Failed to generate digest. Please try again.')
      await fetchDigests()
    } finally {
      setGeneratingId(null)
      clickedId.current = null
    }
  }

  if (loading) return (
    <div className="flex justify-center items-center h-screen">
      <SoundByteLoader size="large" message="Loading your digests..." />
    </div>
  )

  return (
    <div className="min-h-screen relative">
      <GradientMesh />
      {/* Header */}
      <div className="backdrop-blur-3xl border-gray-100 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-2">
          <div className="flex justify-between items-center">
            <h1 className="text-2xl font-black text-gradient flex items-center gap-3">
              <SoundByteIcon size={150} animated={true} />
              SoundByte
            </h1>
            <div className="flex space-x-4">
              <button
                onClick={() => navigate('/playground')}
                className="px-6 py-2.5 text-purple-700 font-medium rounded-full bg-purple-50 transition-all duration-200 hover:shadow-glow hover:scale-[1.02] transform cursor-pointer"
              >
                Playground
              </button>
              <button
                onClick={() => navigate('/profile')}
                className="px-6 py-2.5 text-gray-700 font-medium rounded-full bg-pink-50 transition-all duration-200 hover:shadow-glow hover:scale-[1.02] transform cursor-pointer"
              >
                Profile
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <ConfirmEmailBanner />

        {/* Create Form */}
        {showForm && (
          <div className="bg-white rounded-3xl shadow-lg border border-gray-100 p-8 mb-8">
            <h2 className="text-2xl font-black text-gradient mb-6">Create Audio Digest</h2>
            <form onSubmit={createDigest} className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Title</label>
                <input
                  type="text"
                  required
                  placeholder="e.g., AI News Daily"
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-purple-500/20 focus:border-purple-400 transition-all duration-200 bg-white/50 backdrop-blur-sm"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                />
                {formError.title && (
                  <p className="mt-1 text-sm text-red-600">{formError.title}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">What to search for</label>
                <input
                  type="text"
                  required
                  placeholder="e.g., artificial intelligence breakthroughs"
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-purple-500/20 focus:border-purple-400 transition-all duration-200 bg-white/50 backdrop-blur-sm"
                  value={formData.searchQuery}
                  onChange={(e) => setFormData({ ...formData, searchQuery: e.target.value })}
                />
                {formError.searchQuery && (
                  <p className="mt-1 text-sm text-red-600">{formError.searchQuery}</p>
                )}
              </div>

              <ShowStyleFields
                language={formData.language}
                mood={formData.mood}
                hosts={formData.hosts}
                onChange={(change) => setFormData({ ...formData, ...change })}
              />

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Frequency</label>
                  <select
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-purple-500/20 focus:border-purple-400 transition-all duration-200 bg-white/50 backdrop-blur-sm"
                    value={formData.frequency}
                    onChange={(e) => setFormData({ ...formData, frequency: e.target.value })}
                  >
                    <option value="daily">Daily</option>
                    <option value="weekly">Weekly</option>
                    <option value="monthly">Monthly</option>
                  </select>
                  {formError.frequency && (
                    <p className="mt-1 text-sm text-red-600">{formError.frequency}</p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Audio Length</label>
                  <select
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-purple-500/20 focus:border-purple-400 transition-all duration-200 bg-white/50 backdrop-blur-sm"
                    value={formData.audioLength}
                    onChange={(e) => setFormData({ ...formData, audioLength: Number(e.target.value) })}
                  >
                    <option value="2">2 minutes</option>
                    <option value="5">5 minutes</option>
                    <option value="10">10 minutes</option>
                  </select>
                  {formError.audioLength && (
                    <p className="mt-1 text-sm text-red-600">{formError.audioLength}</p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label htmlFor="first-episode" className="block text-sm font-semibold text-gray-700 mb-2">First Episode</label>
                  <select
                    id="first-episode"
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-purple-500/20 focus:border-purple-400 transition-all duration-200 bg-white/50 backdrop-blur-sm"
                    value={formData.rightAway ? 'now' : 'time'}
                    onChange={(e) => setFormData({ ...formData, rightAway: e.target.value === 'now' })}
                  >
                    <option value="now">Right away</option>
                    <option value="time">At a set time</option>
                  </select>
                  {!formData.rightAway && (
                    <input
                      type="time"
                      required
                      aria-label="Delivery time"
                      className="w-full mt-2 px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-purple-500/20 focus:border-purple-400 transition-all duration-200 bg-white/50 backdrop-blur-sm"
                      value={[formData.preferredHour, formData.preferredMinute].map((n) => String(n).padStart(2, '0')).join(':')}
                      onChange={(e) => {
                        if (!e.target.value) return // Cleared, so keep the last time
                        const [preferredHour, preferredMinute] = e.target.value.split(':').map(Number)
                        setFormData({ ...formData, preferredHour, preferredMinute })
                      }}
                    />
                  )}
                  {formError.preferredHour && (
                    <p className="mt-1 text-sm text-red-600">{formError.preferredHour}</p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Timezone</label>
                  <input
                    type="text"
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl bg-gray-50/50 backdrop-blur-sm cursor-not-allowed"
                    value={formData.timezone}
                    readOnly
                  />
                  {formError.timezone && (
                    <p className="mt-1 text-sm text-red-600">{formError.timezone}</p>
                  )}
                </div>
              </div>

              <div className="flex space-x-4">
                <button
                  type="submit"
                  className="flex-1 bg-gradient-to-r from-purple-600 to-pink-600 text-white py-3 rounded-xl font-semibold hover:shadow-glow transform hover:scale-[1.02] transition-all duration-200"
                >
                  Create Digest
                </button>
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="flex-1 bg-gray-100 text-gray-700 py-3 rounded-xl font-semibold hover:bg-gray-200 transition-all duration-200"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Digests Grid */}
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {/* Create New Digest Card */}

          {/* Existing Digests */}
          {digests.map((digest) => {
            const latestDelivery = digest.deliveries?.[0]
            const isGenerating = generatingId === digest.id || !!digest.progress
            const nextDelivery = digest.outOfTokensUntil ?? digest.nextGenerationAt

            return (
              <div key={digest.id} className="bg-white rounded-2xl shadow-lg border border-gray-100 p-6 card-hover group">
                <div
                  onClick={() => navigate(`/digest/${digest.id}`)}
                  className="cursor-pointer"
                >
                  <div className="flex justify-between items-start mb-4">
                    <h3 className="text-lg font-bold bg-gradient-to-r from-gray-900 to-gray-700 bg-clip-text text-transparent group-hover:from-purple-600 group-hover:to-pink-600 transition-all duration-300">{digest.title}</h3>
                    <button
                      onClick={(e) => {
                        e.stopPropagation()
                        toggleActive(digest)
                      }}
                      className={`px-3 py-1.5 rounded-full text-xs font-bold tracking-wide transition-all duration-200 ${digest.isActive
                        ? 'bg-gradient-to-r from-green-400/20 to-emerald-400/20 text-green-700 border border-green-200'
                        : 'bg-gray-100/80 text-gray-600 border border-gray-200'
                        }`}
                    >
                      {digest.isActive ? 'Active' : 'Paused'}
                    </button>
                  </div>

                  <p className="text-sm text-gray-600 mb-4">"{digest.searchQuery}"</p>

                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-gray-500">Style:</span>
                      <span className="font-medium">{styleName(digest)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500">Frequency:</span>
                      <span className="font-medium">{digest.frequency}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500">Length:</span>
                      <span className="font-medium">{digest.audioLength} min</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500">Next delivery:</span>
                      <span className="font-medium">
                        {user?.emailVerified === false
                          ? 'After you confirm your email'
                          : nextDelivery
                            ? new Date(nextDelivery).toLocaleDateString()
                            : 'Not scheduled'}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500">Total deliveries:</span>
                      <span className="font-medium">{digest._count?.deliveries || 0}</span>
                    </div>
                  </div>

                  {digest.outOfTokensUntil && (
                    <p className="mt-4 px-3 py-2 text-sm text-amber-800 bg-amber-50 border border-amber-200 rounded-xl">
                      You're out of tokens. Episodes start again on{' '}
                      {new Date(digest.outOfTokensUntil).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' })}.
                    </p>
                  )}
                </div>

                {digest.progress && <EpisodeProgress progress={digest.progress} />}

                {/* Audio Player for Latest Delivery - Outside clickable area */}
                {latestDelivery && latestDelivery.audioUrl && (
                  <div className="mt-4" onClick={(e) => e.stopPropagation()}>
                    <AudioPlayer
                      key={latestDelivery.id}
                      src={latestDelivery.audioUrl}
                      title="Latest Episode"
                      subtitle={`Generated: ${new Date(latestDelivery.createdAt).toLocaleDateString()}`}
                      variant="compact"
                    />
                  </div>
                )}

                <div className="mt-4 pt-4 border-t border-gray-100 flex justify-between items-center">
                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      deleteDigest(digest.id)
                    }}
                    className="text-red-500 hover:text-red-700 text-sm font-medium transition-colors duration-200"
                  >
                    Delete
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      generateNow(digest.id)
                    }}
                    disabled={isGenerating}
                    className={`text-sm font-semibold px-4 py-2 rounded-lg transition-all duration-700 ${isGenerating
                      ? 'text-gray-400 cursor-not-allowed'
                      : 'text-purple-600  hover:bg-gradient-to-r hover:from-purple-50 hover:to-pink-50 hover:shadow-soft cursor-pointer'
                      }`}
                  >
                    {isGenerating ? (
                      <span className="flex items-center">
                        <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-purple-600" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                        Generating...
                      </span>
                    ) : (
                      'Generate Now'
                    )}
                  </button>
                </div>
              </div>
            )
          })}

          {!showForm && (
            <button
              onClick={() => setShowForm(true)}
              className="bg-white rounded-2xl shadow-lg border border-gray-100 p-6 min-h-[320px] flex flex-col items-center justify-center gap-4 hover:shadow-glow transform hover:scale-[1.02] transition-all duration-300 group cursor-pointer"
            >
              <div className="w-20 h-20 rounded-full bg-gradient-to-r from-purple-100 to-pink-100 flex items-center justify-center group-hover:from-purple-200 group-hover:to-pink-200 transition-all duration-300">
                <span className="text-4xl text-purple-600">+</span>
              </div>
              <div className="text-center">
                <p className="text-lg font-bold bg-gradient-to-r from-gray-900 to-gray-700 bg-clip-text text-transparent group-hover:from-purple-600 group-hover:to-pink-600 transition-all duration-300">
                  Create New Digest
                </p>
                <p className="text-sm text-gray-500 mt-2">
                  Set up automated audio summaries
                </p>
              </div>
            </button>
          )}
        </div>

      </div>
    </div>
  )
}