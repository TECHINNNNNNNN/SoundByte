import Foundation
import Testing
@testable import Patongko

struct MonthTests {
  private let calendar = Calendar(identifier: .gregorian)
  private var now: Date { date(2027, 1, 2, 12) }

  private func date(_ year: Int, _ month: Int, _ day: Int, _ hour: Int = 9) -> Date {
    calendar.date(from: DateComponents(year: year, month: month, day: day, hour: hour))!
  }

  // One for every day, the newest first
  private func episodes(_ count: Int) -> [Episode] {
    (0..<count).map { back in
      let day = calendar.date(byAdding: .day, value: -back, to: date(2027, 1, 2))!
      return .test("\(back)", at: day.timeIntervalSince1970)
    }
  }

  @Test func aLongListHasMonths() {
    let months = episodes(40).months(now: now)
    #expect(months.map(\.name) == ["January", "December 2026", "November 2026"])
    #expect(months.map(\.days.count) == [2, 31, 7])
    #expect(months[1].days.first?.name == "Thu 31")
  }

  @Test func aShortListHasNone() {
    let months = episodes(8).months(now: now)
    #expect(months.map(\.name) == [nil])
    #expect(months[0].days.first?.name == "Sat 2 Jan")
    #expect([Episode]().months().isEmpty)
  }

  @Test func twoOnOneDayGetTheirTime() {
    let twice = [Episode.test("b", at: date(2027, 1, 2, 18).timeIntervalSince1970)] + episodes(9)
    #expect(twice.months(now: now)[0].days.map(\.name) == ["Sat 2, 18:00", "Sat 2, 09:00", "Fri 1"])
  }

  @Test func aYearOfEpisodesIsQuick() {
    let year = episodes(365)
    let took = ContinuousClock().measure { _ = year.months(now: now) }
    #expect(took < .milliseconds(100))
  }
}
