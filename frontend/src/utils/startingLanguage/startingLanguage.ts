// Which language the form starts with: Thai for people whose browser is in Thai or who are in Thailand
export function startingLanguage(browserLanguage: string, timezone: string) {
  return /^th\b/i.test(browserLanguage) || timezone === 'Asia/Bangkok' ? 'thai' : 'english'
}
