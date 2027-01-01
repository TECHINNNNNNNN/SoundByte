import Foundation
import Testing
@testable import Patongko

struct EpisodeDayTests {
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
    let days = episodes(40).days(now: now)
    #expect(days.compactMap(\.month) == ["January", "December 2026", "November 2026"])
    #expect(days.filter { $0.month != nil }.map(\.name) == ["Sat 2", "Thu 31", "Mon 30"])
    #expect(days.count == 40)
  }

  @Test func aShortListHasNone() {
    let days = episodes(8).days(now: now)
    #expect(days.allSatisfy { $0.month == nil })
    #expect(days.first?.name == "Sat 2 Jan")
    #expect([Episode]().days().isEmpty)
  }

  @Test func theMonthMovesToTheNextOne() {
    let days = Array(episodes(40).dropFirst()).days(now: now)
    #expect(days.first?.month == "January")
    #expect(days.first?.name == "Fri 1")
  }

  @Test func twoOnOneDayGetTheirTime() {
    let twice = [Episode.test("b", at: date(2027, 1, 2, 18).timeIntervalSince1970)] + episodes(9)
    #expect(twice.days(now: now).prefix(3).map(\.name) == ["Sat 2, 18:00", "Sat 2, 09:00", "Fri 1"])
  }

  @Test func aYearOfEpisodesIsQuick() {
    let year = episodes(365)
    let took = ContinuousClock().measure { _ = year.days(now: now) }
    #expect(took < .milliseconds(100))
  }
}
