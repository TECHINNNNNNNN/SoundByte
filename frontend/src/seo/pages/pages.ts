import privacy from '../../book/papers/PrivacyPaper/privacyWords/privacyWords.json' with { type: 'json' }

export interface Page {
  path: string
  title: string
  description: string
  // What a robot reads if it doesn't run JavaScript
  heading: string
  lines: string[]
}

const WHAT = 'Pick a topic and get a short podcast about it in your inbox every day, week or month.'
const SIGN_UP = 'Sign up with your email, Google or GitHub, pick a topic, and get a short podcast about it in your inbox.'
const LOG_IN = 'Log in to see your shows and listen to your episodes.'

// The pages everybody can open without an account, as search engines should show them.
// The front page is also written out in index.html, and a new page needs its address in vercel.json.
export const pages: Page[] = [
  {
    path: '/',
    title: 'Patongko: short AI podcasts on any topic',
    description: `Don't read. Just listen. ${WHAT}`,
    heading: 'Patongko',
    lines: [WHAT],
  },
  {
    path: '/about',
    title: 'About Patongko',
    description:
      'The fried dough you eat with your morning coffee. This one you listen to. Made by Techin Chompooborisuth (Boom) in Bangkok.',
    heading: 'Patongko',
    lines: [
      'The fried dough you eat with your morning coffee. This one you listen to.',
      WHAT,
      'If you log in with Google, I get your name, email, picture and account number. They run your account, nothing else.',
    ],
  },
  {
    path: '/privacy',
    title: 'Privacy at Patongko',
    description:
      "What the shop knows about you, who helps me, and how to throw it all away. There are no ads here, and I don't sell any of this.",
    heading: privacy.title,
    lines: [privacy.about, ...privacy.parts.flatMap(({ title, lines }) => [title, ...lines]), privacy.changed],
  },
  {
    path: '/register',
    title: 'Sign up for Patongko',
    description: SIGN_UP,
    heading: 'Sign up',
    lines: [SIGN_UP],
  },
  {
    path: '/login',
    title: 'Log in to Patongko',
    description: LOG_IN,
    heading: 'Log in',
    lines: [LOG_IN],
  },
]
