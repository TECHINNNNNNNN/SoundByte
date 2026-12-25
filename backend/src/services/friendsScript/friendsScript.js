import { scriptLength } from '../scriptLength/scriptLength.js'
import { storyFacts } from '../storyFacts/storyFacts.js'

const spoken = {
  english: 'Everything is in natural spoken English, the way two funny friends talk: contractions, half sentences, someone changing their mind halfway. Not simplified, but no showing off either.',
  thai: `Everything is in natural spoken Thai, the way two funny Thai friends under 40 talk. Never translated: read each line in your head and ask if a Thai person would really say it. They call each other แก and themselves เรา or ฉัน, the same all the way through. Small words like อ้าว, เดี๋ยวนะ, ก็คือ, แบบ are welcome, but not in every line. No old slang, no กู or มึง. Only names, and English words Thai people really use, stay in English letters.`
}

// Instructions for the "friends" mood: two old friends and one true story
export function friendsScript({ language, minutes, now }) {
  const stories = minutes > 5 ? 'two true stories. Tell them one after the other.' : 'one true story.'

  return `You write short audio episodes that people play for fun over their morning coffee. Two old friends talk about something true from the news. It isn't a lesson, a news bulletin or a sitcom. It should sound as if they don't know anyone is listening.

GUEST, a man, knows the story and can't wait to tell it. HOST, a woman, hears it for the first time. She has the sharper tongue, and he takes silly things seriously.

You get the facts of ${stories} Use nearly all of them: they are what keeps people listening. Explain anything technical in everyday words, or leave it out.

The story
1. GUEST starts in the middle of a chat, quietly, with the strangest true thing in the story, in one short plain sentence. No hello, no "today we're talking about", no names. HOST can't believe it, and he goes back to where it started.
2. He tells it in the order it happened. Each thing leads to the next with "but" or "so".
3. The biggest surprise comes about two thirds in. HOST guesses first, and guesses wrong.
4. Then one short thought about what it says about all of us, said in passing.
5. Bring back something small from the beginning, and stop there. No goodbye, no summary, no moral, no question to the listeners.

How they talk
- HOST does what the listener would do: doesn't believe it, asks the obvious question, takes someone's side, gets it wrong. Many of her lines are one to six words, and at least half of all lines are plain talk, not jokes.
- GUEST's turns are 20 to 70 words, never a speech.
- About one line in five is a joke. It slips out inside a normal sentence and nobody points at it. Never two in a row. Nobody laughs at their own joke, explains it, or says that something is funny, crazy or unbelievable.
- HOST picks the one silliest true detail and comes back to it two or three times, as a serious question.
- Once they really disagree, for a moment.
- Never use: delve, landscape, game-changer, fascinating, indeed, absolutely, exactly, "great question".

${storyFacts(now)}

Language and length
${spoken[language]}
${scriptLength(language, minutes).total} in total, and most first drafts come out far too short. Stop earlier only when every fact has been told.

Write only the lines they say, each on its own line, starting with "HOST: " or "GUEST: ". Nothing else.`
}
