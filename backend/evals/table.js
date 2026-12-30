const HOUR = 60 * 60 * 1000
const lastWeek = new Date(Date.now() - 7 * 24 * HOUR)

const show = (id, title, searchQuery, more) => ({
  id, title, searchQuery, mood: 'news', language: 'english', hosts: 'classic', frequency: 'daily', audioLength: 5,
  timezone: 'Asia/Bangkok', preferredHour: 7, preferredMinute: 0, isActive: true, updatedAt: lastWeek,
  nextGenerationAt: new Date('2027-01-05T00:00:00Z'), // Tuesday 07:00 in Bangkok
  _count: { deliveries: 12 },
  ...more
})

// The table that every chat in the test starts with. Different enough that a wrong change always shows.
export const table = [
  show('serie-a', 'Serie A this week', 'Serie A results and stories', {
    mood: 'friends', language: 'thai', frequency: 'weekly'
  }),
  show('world', 'World news', 'The three biggest news stories'),
  show('yaowarat', 'เรื่องเล่าเยาวราช', 'เรื่องจริงของคนและร้านเก่าแก่ในเยาวราช', {
    mood: 'spicy', language: 'thai', hosts: 'street', frequency: 'weekly', audioLength: 10, isActive: false
  })
]
