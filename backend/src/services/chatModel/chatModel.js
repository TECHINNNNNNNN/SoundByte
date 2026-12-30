// The model that answers in the chat. OpenAI retires model IDs, so it lives in one place and can be overridden.
export const CHAT_MODEL = process.env.CHAT_MODEL || 'gpt-6-luna'
