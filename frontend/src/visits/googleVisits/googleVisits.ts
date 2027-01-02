import { YEAR } from '../cookieAnswer/cookieAnswer.ts'

// Google Analytics, for the people who said yes. Nothing of Google is loaded before that.

declare global {
  interface Window {
    dataLayer?: unknown[]
    gtag?: (...call: unknown[]) => void
    [off: `ga-disable-${string}`]: boolean | undefined
  }
}

const SETTINGS = {
  send_page_view: false, // We do that ourselves, with a clean address
  cookie_domain: 'none', // Only for the website, so our server never gets these cookies
  cookie_expires: YEAR,
  allow_google_signals: false,
}

// They said yes to counting, not to ads
const ALLOWED = {
  analytics_storage: 'granted',
  ad_storage: 'denied',
  ad_user_data: 'denied',
  ad_personalization: 'denied',
}

// A link in one of our emails has a secret code in it, so of the page before this one only the site is kept.
const siteOf = (address: string) => (address ? new URL(address).origin : '')

function load(id: string) {
  window.dataLayer = []
  // Google wants `arguments` itself, and ignores an array
  window.gtag = function () {
    // eslint-disable-next-line prefer-rest-params
    window.dataLayer!.push(arguments)
  }
  const script = document.createElement('script')
  script.src = `https://www.googletagmanager.com/gtag/js?id=${id}`
  script.async = true
  document.head.append(script)
}

export function countForGoogle(id: string, path: string) {
  window[`ga-disable-${id}`] = false
  const isFirst = !window.gtag
  // The script can read the address by itself, so it never starts on a page with something secret in there
  if (isFirst && location.pathname + location.search !== path) return
  if (isFirst) load(id)
  const tell = window.gtag!

  const page = { page_location: location.origin + path, page_referrer: siteOf(document.referrer) }
  if (isFirst) {
    // After `js` Google starts counting by itself, with the whole address. So it has to know all this before.
    tell('consent', 'default', ALLOWED)
    tell('set', { ...SETTINGS, ...page })
    tell('js', new Date())
    tell('config', id, SETTINGS)
  } else tell('set', page)
  tell('event', 'page_view')
}

// They said no, maybe after a yes. Google stops and its cookies are gone. Only a page they opened in the
// last few seconds, when it was still a yes, can already be on its way.
export function forgetGoogle(id: string) {
  window[`ga-disable-${id}`] = true
  for (const name of ['_ga', id.replace('G-', '_ga_')]) document.cookie = `${name}=; path=/; max-age=0`
}
