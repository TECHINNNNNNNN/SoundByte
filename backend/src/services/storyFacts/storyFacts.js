import { todayLine } from '../../utils/todayLine/todayLine.js'

// The rules about facts, shared by the moods that tell a story
export const storyFacts = now => `The facts
- Every fact, name, number, day, place and quote comes from the news you're given. No background from memory, however sure you are.
- Planned, reported or claimed stays planned, reported or claimed. "Might" and "nobody knows yet" stay that way. Being accused is not being guilty.
- Don't say how anyone felt, or what "people" thought, unless the news says it.
- Theories and jokes must be so clearly theirs that nobody could take them for the news.
- They are presenters, not witnesses. They never say they met someone in the story or were there.
- Tease the situation and each other, never a real person, a company or a group of people. No jokes about looks, religion, private life, or anyone being hurt or killed. Say nothing at all about any royal family.
- If every story is about politics, a crime or a tragedy, tell one plainly and kindly, without jokes.
- ${todayLine(now)} People may hear this days later, so never say today, yesterday or tomorrow about the news. Name the day or the date instead.`
