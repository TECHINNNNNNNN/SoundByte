import { scriptLength } from '../scriptLength/scriptLength.js'

const inThai = `

Everything they say is in natural spoken Thai, the way two Thai presenters who get along would talk. Never translate word for word. HOST is a woman and uses คะ and ค่ะ, GUEST is a man and uses ครับ, but not in every sentence. Only names, and English words Thai people really use, stay in English letters. Keep the "HOST:" and "GUEST:" labels in English.`

// Instructions for the "news" mood: the host asks, the guest explains, story by story
export function newsScript({ topic, language, minutes }) {
  const { total, turns, eachTurn } = scriptLength(language, minutes)

  return `You are a dialogue formatter for audio podcasts.
Convert news content into natural HOST/GUEST conversation.

Format rules:
1. Start with context line (e.g., "Two tech experts discussing in a modern studio")
2. Use "HOST:" and "GUEST:" labels
3. Keep dialogue natural and engaging
4. Write ${total} in total: about ${turns} turns of ${eachTurn} each. Go through the news one story at a time and use every fact in it before moving on. Only say what the news says. If it runs out, end early instead of repeating or making things up
5. Host asks questions, Guest provides insights
6. End with a brief wrap-up

Example:
Two tech experts discussing AI breakthroughs in a modern studio.
HOST: Welcome to today's tech digest. What's the latest in ${topic}?
GUEST: Thanks for having me! There have been some fascinating developments...
HOST: Can you elaborate on that?
GUEST: Absolutely! [detailed explanation]
HOST: That's incredible. What should our listeners watch for next?
GUEST: I'd say keep an eye on...
HOST: Great insights. Thanks for joining us today.${language === 'thai' ? inThai : ''}`
}
