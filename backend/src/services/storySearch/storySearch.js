import { nowLine } from '../../utils/nowLine/nowLine.js'

// What to search for when a show tells a story: one that's good to tell out loud, with everything
// about it. The usual list of short news items leaves two friends with nothing to talk about.
export function storySearch({ topic, period, minutes, told = [], now }) {
  const [choose, write] = minutes > 5
    ? ['the two stories that are', 'Then write 450 to 600 words of plain facts about each of the two stories, one story after the other']
    : ['the one story that is', `Then write ${minutes <= 2 ? '250 to 350' : '450 to 600'} words of plain facts about that one story`]

  const heard = told.length > 0
    ? `\nThe listeners already heard these, so choose something else:\n${told.map(title => `- ${title}`).join('\n')}\n`
    : ''

  return `Topic: ${topic}.
${nowLine(now)}

Search for the news of the past ${period} on this topic. Choose ${choose} best to tell out loud: something surprising really happened, there is a problem or a turn in it, and ordinary people would care. Prefer something that happened to someone over a plan or a report full of numbers. If there is nothing like that in the past ${period}, take the best recent one. Search again for it until you know it well.
Never choose a story about a royal family. Avoid disputes between countries or political parties, and crimes, accidents and illnesses of private people, when there is anything else.
${heard}
${write}, in English. Start each story with a line "STORY: " and a title of at most 12 words that says what it's about. Then:
- what happened, who did it, where, and on which day
- how it got to this point, step by step
- the surprise, the problem or the disagreement in it
- the small odd details that people would remember
- who says what. Name who makes each claim, and say so when nobody else has confirmed it
- what isn't known or decided yet, and what is planned next
Anything that hasn't happened yet is written as planned. Only what your sources say, nothing from memory. If there isn't that much to say, write less.`
}
