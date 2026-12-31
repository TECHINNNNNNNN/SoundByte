// What the privacy paper says. Every line is a promise, so when the site starts to keep, send or forget
// something else, change it here too.
export const PRIVACY_WORDS = [
  {
    title: 'What I keep',
    lines: [
      "Your name, your email, and your password as a scrambled code that even I can't read.",
      'If you log in with Google or GitHub, I get your name, email, picture and account number from them. I use those to run your account, and for nothing else.',
      "Your shows, episodes and chats, and how much of your plan you've used.",
      'Your card number goes straight to Stripe. I never see it.',
    ],
  },
  {
    title: 'Who helps me',
    lines: [
      "Google finds the news, writes the episodes and reads them out. OpenAI answers you in the chat, and can see your shows there. They get your topics and your chats, but not your name or email, unless you write those in there yourself. They don't train their AI on any of it, and normally erase it within 55 days.",
      'Resend sends the emails, and keeps a copy for 30 days. Stripe takes the payments, so it gets your email when you pay.',
      'If you write to me, ImprovMX passes it on to my inbox, and notes who wrote for 7 days.',
      'Vercel, Railway, Neon and Amazon run the site and keep its files, mostly outside Thailand. Like any website, they see your IP address and note it for a while.',
      'Every episode has a long secret link. Anyone you give it to can listen.',
    ],
  },
  {
    title: 'In your browser',
    lines: [
      "Two cookies keep you logged in, until you've been away for 7 days. A third one lasts 15 minutes, while you log in with Google or GitHub. A few small notes remember things like the last episode you heard.",
    ],
  },
  {
    title: "When you've had enough",
    lines: [
      "Everything stays until you throw it away. You can do that yourself, with one episode, a chat, a show or your whole account. It's gone from here right away, and from the backup a day later.",
      "I keep one thing until your free month is over: a code made from your email, and how much you used. It stops people from deleting their account to get a second free month. I can't turn that code back into your email.",
      'The companies above erase their copies in their own time, and Stripe keeps its payment records.',
    ],
  },
]
