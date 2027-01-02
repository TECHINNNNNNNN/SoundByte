import { cleanPath } from '../cleanPath/cleanPath.ts'

// Vercel's counter. It has no cookies and can't tell who someone is, so it counts everybody.

type Visit = { url: string }
type Call = ['pageview', { path: string; route: string }] | ['beforeSend', (visit: Visit) => Visit]

declare global {
  interface Window {
    va?: (...call: Call) => void
    vaq?: Call[]
  }
}

// The script puts "?token=" back behind the path we give it, so this is the last chance to take it off.
function clean(visit: Visit) {
  const { origin, pathname } = new URL(visit.url)
  return { ...visit, url: origin + cleanPath(pathname) }
}

// Calls wait in a list until the script is there, which is how Vercel wants it.
function load() {
  window.va = (...call) => (window.vaq ??= []).push(call)
  window.va('beforeSend', clean)
  const script = document.createElement('script')
  script.src = '/_vercel/insights/script.js'
  script.defer = true
  script.dataset.disableAutoTrack = '1' // or it would send the whole address by itself
  document.head.append(script)
}

export function countForVercel(path: string) {
  if (!window.va) load()
  window.va!('pageview', { path, route: path })
}
