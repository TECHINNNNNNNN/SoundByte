import Foundation

// One part of a long list of episodes, with the month written above it
struct Month: Identifiable {
  static let shortList = 8 // Up to this many episodes fit on a small paper

  let name: String? // A short list has no months
  var days: [Day]
  var id: Episode.ID? { days.first?.id }

  struct Day: Identifiable {
    let episode: Episode
    let name: String
    var id: Episode.ID { episode.id }
  }
}

extension [Episode] {
  // In the order they come in, the newest first
  func months(now: Date = .now) -> [Month] {
    let days = map { $0.createdAt.day(now: now) }
    let howMany = Dictionary(grouping: days, by: \.self).mapValues(\.count)

    var months: [Month] = []
    for (episode, day) in zip(self, days) {
      let month = count > Month.shortList ? episode.createdAt.month(now: now) : nil
      if months.isEmpty || months.last?.name != month { months.append(Month(name: month, days: [])) }

      let name = month == nil ? day : episode.createdAt.dayOfMonth
      // The time comes with it where there are more on one day
      let time = howMany[day]! > 1 ? ", \(episode.createdAt.time)" : ""
      months[months.count - 1].days.append(Month.Day(episode: episode, name: name + time))
    }
    return months
  }
}
