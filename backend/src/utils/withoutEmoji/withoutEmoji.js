const EMOJI = /[\p{Extended_Pictographic}\p{Regional_Indicator}\u{1F3FB}-\u{1F3FF}\uFE0F\u200D\u20E3]/gu

// "Football ⚽ today" becomes "Football today"
export const withoutEmoji = text => text.replace(EMOJI, '').replace(/\s+/g, ' ').trim()
