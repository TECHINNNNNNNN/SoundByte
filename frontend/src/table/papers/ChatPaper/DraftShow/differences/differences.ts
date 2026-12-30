import type { Written } from '../../onPaper/onPaper'

// Only what's different from how the show was
export const differences = (was: Written, now: Written): Written =>
  Object.fromEntries(Object.entries(now).filter(([name, value]) => value !== was[name as keyof Written]))
