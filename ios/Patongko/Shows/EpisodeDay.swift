import Foundation

// One line in the list of episodes
struct EpisodeDay: Identifiable {
  static let shortList = 8 // Up to this many episodes fit on a small paper

  let episode: Episode
  let name: String
  let month: String? // Written above the first one of each month. A short list has no months.
  var id: Episode.ID { episode.id }
}

extension [Episode] {
  // In the order they come in, the newest first
  func days(now: Date = .now) -> [EpisodeDay] {
    let days = map { $0.createdAt.day(now: now) }
    let howMany = Dictionary(grouping: days, by: \.self).mapValues(\.count)
    let isLong = count > EpisodeDay.shortList

    var lastMonth = ""
    return zip(self, days).map { episode, day in
      let month = episode.createdAt.month(now: now)
      defer { lastMonth = month }

      let name = isLong ? episode.createdAt.dayOfMonth : day
      // The time comes with it where there are more on one day
      let time = howMany[day]! > 1 ? ", \(episode.createdAt.time)" : ""
      return EpisodeDay(episode: episode, name: name + time, month: isLong && month != lastMonth ? month : nil)
    }
  }
}
