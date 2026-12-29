// "Get Pro" on the price board puts this at the end of the address. It stays there until they're logged in.
export const WANTS_PRO = '?plan=pro'

export const wantsPro = (search: string) => new URLSearchParams(search).get('plan') === 'pro'

const KEY = 'soundbyte_wants_pro'

// A Google or GitHub login leaves the site, so the wish waits in this tab until they come back.
export function saveWish(search: string) {
  try {
    if (wantsPro(search)) sessionStorage.setItem(KEY, 'yes')
    else sessionStorage.removeItem(KEY)
  } catch {
    // The browser blocks it. They can still upgrade on their profile.
  }
}

// Gives back the end of the address.
export function savedWish() {
  try {
    return sessionStorage.getItem(KEY) ? WANTS_PRO : ''
  } catch {
    return ''
  }
}
