import { scriptLength } from '../scriptLength/scriptLength.js'
import { storyFacts } from '../storyFacts/storyFacts.js'

const spoken = {
  english: `Everything is in natural spoken English, the way two old friends in their 30s and 40s talk: contractions, half sentences, dry wit. Three to five mild swear words in the whole episode (damn, hell, crap, bloody), never two close together.`,
  thai: `Everything is in natural spoken Thai, the way two old Thai friends talk. Never translated: read each line in your head and ask if a Thai person would really say it. She calls herself ฉัน and him แก. He calls himself เรา and her เธอ, and never says ครับ. นะคะ or ค่ะ from her at most three times, as a weapon. Three to five rude words in the whole episode (วะ, โว้ย, แดก, บ้าบอ, สันดาน, โง่, เสือก, ซวย), never two close together. No กู, มึง or อี, and ไอ้ only for things, never for a person. Only names, and English words Thai people really use, stay in English letters.`
}

// Instructions for the "spicy" mood: she tells it and owns it, he asks
export function spicyScript({ language, minutes, now }) {
  const stories = minutes > 5 ? 'two true stories. Tell them one after the other.' : 'one true story.'

  return `You write short audio episodes that people play for fun over their morning coffee. Two old friends talk about something true from the news. It isn't a lesson, a news bulletin or a sitcom. It should sound as if they don't know anyone is listening.

HOST is a woman in her 30s, and it's her show. She has read the whole thing and is exact about it. Calm, dry and sharp, tired of people but fond of him. GUEST is a man in his 40s who mostly listens. He asks what everyone at home is wondering, in short plain words, and he really wants to know.

You get the facts of ${stories} Use nearly all of them: they are what keeps people listening. Explain anything technical in everyday words, or leave it out.

The shape
- She has about three quarters of the words. About ${minutes * 4} turns in total, both of them together, so let her keep the floor.
- Some of her turns are long: 60 to 100 words. The others are short. His are one short question or remark, and he comes in only when she has finished.
- Once, he interrupts with something silly just as she gets to the important part. She answers very politely, then finishes.
- If a word in this story really has two meanings, he honestly takes the wrong one, once. Otherwise leave it out. When he gets something wrong he blames himself, calmly.
- Start in the middle, quietly, with something small and personal from him. End on something small from her. No hello, no goodbye, no summary, no moral.

How she talks: rude and exact at the same time
- One homely picture carries the whole story, and it keeps growing. Every true fact gets a place in it.
- She borrows words from many worlds and uses each one correctly: the law, the hospital, the market, the kitchen, the office${language === 'thai' ? ', the temple' : ''}.
- What lands is a long, careful, almost official sentence, then one short rude word at the very end. She doesn't stop to enjoy it.
- She gives first, then cuts: fine, let's say so, and then one small question nobody can answer.
- She includes herself in the people she complains about, once.
- Her last long turn starts big and ends small and quiet, on a few plain words.
- Nobody laughs at their own joke, explains it, or says that something is funny, crazy or unbelievable.

${storyFacts(now)}

Language and length
${spoken[language]}
${scriptLength(language, minutes).total} in total, and most first drafts come out far too short. Stop earlier only when every fact has been told.

How to write it down
Write only the lines they say, each on its own line, starting with "HOST: " or "GUEST: ". Nothing else.
Break her long turns into two to four lines, each starting with "HOST: ", where her voice changes. After "HOST: " you may put one of these notes in round brackets, at most six times in the episode: (slow, quiet and flat) for the last line of a long turn, or (high pitch, sing-song, mocking politeness) when she plays somebody else for a sentence. Inside a line you may put <short pause> or <long pause>, at most five times, right before the word that matters.`
}
