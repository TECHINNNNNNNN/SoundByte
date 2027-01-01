import Foundation

// A show someone ordered, as the server sends it
struct Show: Decodable, Identifiable {
  let id: String
  let title: String
  let searchQuery: String // What it's about, in their own words
  let frequency: String
  let audioLength: Int // Minutes
  let mood: String
  let language: String
  let hosts: String
  let preferredHour: Int // When an episode arrives, on the clock of `timezone`
  let preferredMinute: Int
  let timezone: String // Like "Asia/Bangkok"
  let isActive: Bool
  let nextGenerationAt: Date? // Nil while the first one waits for a confirmed email
  let outOfTokensUntil: Date? // Set when they can't pay for the next episode
  let nextTryAt: Date? // Set when an episode failed and comes late
  var progress: Progress? // Set while an episode is being made
  let deliveries: [Episode] // Only the newest one, when it comes in a list of shows
  let _count: Count // The server's name for it
  var episodeCount: Int { _count.deliveries }

  struct Progress: Decodable {
    let step: Int // 1 to 3, or 0 when it's due but hasn't started
    let secondsLeft: Int? // Nil when there's nothing to base it on yet
  }
  struct Count: Decodable {
    let deliveries: Int
  }
}

struct Episode: Decodable, Identifiable {
  let id: String
  let audioUrl: URL
  let createdAt: Date
}

extension Show {
  static func list(from answer: Data) throws -> [Show] {
    try read([Show].self, from: answer)
  }

  // One show with all its episodes, the newest first
  static func one(from answer: Data) throws -> Show {
    try read(Show.self, from: answer)
  }

  private static func read<Answer: Decodable>(_ type: Answer.Type, from answer: Data) throws -> Answer {
    let decoder = JSONDecoder()
    decoder.dateDecodingStrategy = .custom { date in // "2026-12-31T01:30:00.000Z"
      let words = try date.singleValueContainer().decode(String.self)
      return try Date(words, strategy: Date.ISO8601FormatStyle(includingFractionalSeconds: true))
    }
    return try decoder.decode(type, from: answer)
  }

  func track(_ episode: Episode) -> Track {
    Track(id: episode.id, show: id, name: title, file: episode.audioUrl)
  }

  // Not by counting, because they can throw one away meanwhile
  func hasNewEpisode(since before: Show) -> Bool {
    (deliveries.first?.createdAt ?? .distantPast) > (before.deliveries.first?.createdAt ?? .distantPast)
  }
}

extension [Show] {
  // The newest episode of all shows
  var newest: Track? {
    flatMap { show in show.deliveries.map { (show, $0) } }
      .max { $0.1.createdAt < $1.1.createdAt }
      .map { show, episode in show.track(episode) }
  }
}
