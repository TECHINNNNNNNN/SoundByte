import api from './api'
import type { Frequency, Language, Mood, Hosts } from '../utils/showStyles/showStyles'

export interface Digest {
  id: string
  title: string
  searchQuery: string
  frequency: Frequency
  audioLength: number
  language: Language
  mood: Mood
  hosts: Hosts
  timezone: string
  preferredHour: number
  preferredMinute: number
  isActive: boolean
  nextGenerationAt: string | null // Null while the first one waits for a confirmed email
  outOfTokensUntil?: string | null // Set when they can't pay for the next episode
  nextTryAt?: string | null // Set when an episode failed and comes late
  progress?: EpisodeProgress | null // Set while an episode is being made
  lastGeneratedAt?: string
  deliveries?: DigestDelivery[]
  _count?: { deliveries: number }
}

export interface EpisodeProgress {
  step: number // 1 to 3, or 0 when it's due but hasn't started
  secondsLeft: number | null // Null when there's nothing to base it on yet
}

export interface DigestDelivery {
  id: string
  digestId: string
  audioUrl: string
  transcript: string
  delivered: boolean
  deliveredAt?: string
  createdAt: string
}

// What someone picks for a show, and can change later
export type ShowChoices = Pick<
  Digest,
  'title' | 'searchQuery' | 'frequency' | 'audioLength' | 'language' | 'mood' | 'hosts'
>

export interface CreateDigestDto extends ShowChoices {
  timezone: string
  rightAway: boolean // Make the first episode now, instead of at the chosen time
  preferredHour: number
  preferredMinute: number
  weekday?: Weekday | null // The day a weekly show comes. Without it, the first one is today or tomorrow
}

export type Weekday = 'monday' | 'tuesday' | 'wednesday' | 'thursday' | 'friday' | 'saturday' | 'sunday'

// A show that the chat wrote down. There is no show yet, only this, until they order it.
export interface Draft extends ShowChoices {
  weekday: Weekday | null
  time: string | null // "07:00", or null to get the first one right away
}

// A change to a show that's already there: only what's different. It stays on paper until they save it.
export interface ShowChange extends Partial<Draft> {
  showId: string
  isActive?: boolean
}

interface GeneratedEpisode {
  message: string
  audioUrl: string
  deliveryId: string
  emailed: boolean
}

class DigestService {
  async getDigests(): Promise<Digest[]> {
    const { data } = await api.get<Digest[]>('/digests')
    return data
  }

  async getDigest(id: string): Promise<Digest> {
    const { data } = await api.get<Digest>(`/digests/${id}`)
    return data
  }

  async createDigest(digest: CreateDigestDto): Promise<Digest> {
    const { data } = await api.post<Digest>('/digests', digest)
    return data
  }

  async updateDigest(id: string, updates: Partial<CreateDigestDto & Pick<Digest, 'isActive'>>): Promise<Digest> {
    const { data } = await api.put<Digest>(`/digests/${id}`, updates)
    return data
  }

  async deleteDigest(id: string): Promise<void> {
    await api.delete(`/digests/${id}`)
  }

  async generateDigest(id: string): Promise<GeneratedEpisode> {
    // No timeout for generation - let it take as long as needed
    const { data } = await api.post<GeneratedEpisode>(`/digests/${id}/generate`, {}, {
      timeout: 0 // Unlimited timeout for development
    })
    return data
  }

  async deleteAudio(id: string): Promise<void> {
    await api.delete(`/digests/audio/${id}`)
  }
}

export default new DigestService()