interface Month {
  tokensUsed: number
  tokensAllocated: number // Kept for episodes that are still to come
  tokenLimit: number
}

// How much of this month is gone and how much is kept for coming episodes, in percent.
// Rounded so that something small doesn't look like nothing.
export function usage({ tokensUsed, tokensAllocated, tokenLimit }: Month) {
  const percent = (tokens: number) => Math.ceil((tokens / tokenLimit) * 100)
  const used = Math.min(100, percent(tokensUsed))
  return { used, kept: Math.min(100 - used, percent(tokensAllocated)) }
}
