import { LANGUAGES, MOODS, HOSTS } from '../showStyles/showStyles.js'

// Says what's wrong with a show's language, mood or hosts, or null if they go together
export function showStyleProblem({ language, mood, hosts }) {
  if (!LANGUAGES.includes(language)) return `Language must be one of: ${LANGUAGES.join(', ')}`
  if (!MOODS.includes(mood)) return `Mood must be one of: ${MOODS.join(', ')}`
  if (!Object.keys(HOSTS).includes(hosts)) return `Hosts must be one of: ${Object.keys(HOSTS).join(', ')}`
  if (!HOSTS[hosts].languages.includes(language)) return `These hosts don't speak ${language === 'thai' ? 'Thai' : 'English'} yet`
  return null
}
