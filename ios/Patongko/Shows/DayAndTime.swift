import Foundation

extension Date {
  // "tomorrow, 07:00" or "Mon 4 Jan, 09:00". The year only comes with it when it's more than half a year away.
  func dayAndTime(now: Date = .now) -> String {
    let tomorrow = Self.calendar.date(byAdding: .day, value: 1, to: now)!
    let isFar = abs(timeIntervalSince(now)) > 183 * 24 * 60 * 60

    let day = if Self.calendar.isDate(self, inSameDayAs: now) {
      "today"
    } else if Self.calendar.isDate(self, inSameDayAs: tomorrow) {
      "tomorrow"
    } else {
      written(isFar ? "EEE d MMM y" : "EEE d MMM")
    }
    return "\(day), \(written("HH:mm"))"
  }

  // Our own calendar and language, because a Thai iPhone can be in the year 2570
  private static let calendar = Calendar(identifier: .gregorian)

  private func written(_ format: String) -> String {
    let writer = DateFormatter()
    writer.calendar = Self.calendar
    writer.locale = Locale(identifier: "en_GB")
    writer.dateFormat = format
    return writer.string(from: self)
  }
}
