// The choices for a show, with what to expect. The server has the same list in its showStyles.js.
export const LANGUAGES = {
  english: { name: 'English' },
  thai: { name: 'Thai' }
}

export const MOODS = {
  news: { name: 'News', hint: 'The host asks, the guest explains. Several stories in each episode.' },
  friends: { name: 'Friends', hint: 'Two old friends and one true story. Relaxed and funny.' },
  spicy: { name: 'Spicy', hint: 'One true story, and she holds nothing back. Has some rude words.' }
}

export const HOSTS = {
  classic: { name: 'Classic', hint: 'Clear and friendly, like on the radio.' },
  street: { name: 'Street', hint: 'Rough and laid-back, like friends at a food stall. Thai only.' }
}

export const FREQUENCIES = {
  daily: { name: 'day' },
  weekly: { name: 'week' },
  monthly: { name: 'month' }
}

export type Language = keyof typeof LANGUAGES
export type Mood = keyof typeof MOODS
export type Hosts = keyof typeof HOSTS
export type Frequency = keyof typeof FREQUENCIES

// "Spicy, Thai" for a bill. Empty for a second or two after an update, when the page is
// already new but the server isn't yet.
export function styleName({ mood, language }: { mood: Mood; language: Language }) {
  return [MOODS[mood]?.name, LANGUAGES[language]?.name].filter(Boolean).join(', ')
}
