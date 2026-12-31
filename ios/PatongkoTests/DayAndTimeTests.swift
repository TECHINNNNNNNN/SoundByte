import Foundation
import Testing
@testable import Patongko

struct DayAndTimeTests {
  private func date(_ year: Int, _ month: Int, _ day: Int, _ hour: Int, _ minute: Int) -> Date {
    Calendar(identifier: .gregorian)
      .date(from: DateComponents(year: year, month: month, day: day, hour: hour, minute: minute))!
  }

  @Test func saysTodayAndTomorrowAlsoAroundNewYear() {
    let now = date(2026, 12, 31, 23, 0)
    #expect(date(2026, 12, 31, 23, 59).dayAndTime(now: now) == "today, 23:59")
    #expect(date(2027, 1, 1, 7, 5).dayAndTime(now: now) == "tomorrow, 07:05")
    #expect(date(2027, 1, 1, 0, 0).dayAndTime(now: now) == "tomorrow, 00:00")
  }

  @Test func namesTheDayAndTheYearOnlyWhenItIsFarAway() {
    let now = date(2026, 12, 29, 16, 0)
    #expect(date(2027, 1, 4, 9, 0).dayAndTime(now: now) == "Mon 4 Jan, 09:00")
    #expect(date(2025, 12, 1, 9, 0).dayAndTime(now: now) == "Mon 1 Dec 2025, 09:00")
  }
}
