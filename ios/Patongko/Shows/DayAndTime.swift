import Foundation

extension Date {
  // "tomorrow, 07:00" or "Mon 4 Jan, 09:00"
  func dayAndTime(now: Date = .now) -> String {
    let tomorrow = Self.calendar.date(byAdding: .day, value: 1, to: now)!

    let day = if Self.calendar.isDate(self, inSameDayAs: now) {
      "today"
    } else if Self.calendar.isDate(self, inSameDayAs: tomorrow) {
      "tomorrow"
    } else {
      day(now: now)
    }
    return "\(day), \(time)"
  }

  // "Mon 4 Jan". The year only comes with it when it's more than half a year away.
  func day(now: Date = .now) -> String {
    let isFar = abs(timeIntervalSince(now)) > 183 * 24 * 60 * 60
    return written(isFar ? "EEE d MMM y" : "EEE d MMM")
  }

  // "Mon 4"
  var dayOfMonth: String { written("EEE d") }

  // "January", or "December 2026" in another year
  func month(now: Date = .now) -> String {
    let isThisYear = Self.calendar.isDate(self, equalTo: now, toGranularity: .year)
    return written(isThisYear ? "MMMM" : "MMMM y")
  }

  var time: String { written("HH:mm") }

  // Our own calendar and language, because a Thai iPhone can be in the year 2570
  private static let calendar = Calendar(identifier: .gregorian)

  // Making one is slow, and a list can have hundreds of dates. A new one for each time zone, for people who travel.
  private static var writers: [String: DateFormatter] = [:]

  private func written(_ format: String) -> String {
    let key = "\(format) \(TimeZone.current.identifier)"
    if let writer = Self.writers[key] { return writer.string(from: self) }

    let writer = DateFormatter()
    writer.calendar = Self.calendar
    writer.locale = Locale(identifier: "en_GB")
    writer.timeZone = .current
    writer.dateFormat = format
    Self.writers[key] = writer
    return writer.string(from: self)
  }
}
