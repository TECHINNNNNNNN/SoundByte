import Foundation

// A show someone ordered, as the server sends it
struct Show: Decodable, Identifiable {
  let id: String
  let title: String
  let searchQuery: String // What it's about, in their own words
  let audioLength: Int // Minutes
  let mood: String
  let language: String
  let isActive: Bool
  let nextGenerationAt: Date? // Nil while the first one waits for a confirmed email
  let outOfTokensUntil: Date? // Set when they can't pay for the next episode
  let nextTryAt: Date? // Set when an episode failed and comes late
  let progress: Progress? // Set while an episode is being made
  let deliveries: [Episode] // Only the newest one, when it comes in a list of shows

  struct Progress: Decodable {
    let step: Int // 1 to 3, or 0 when it's due but hasn't started
  }
}

struct Episode: Decodable, Identifiable {
  let id: String
  let audioUrl: URL
  let createdAt: Date
}

extension Show {
  static func list(from answer: Data) throws -> [Show] {
    let decoder = JSONDecoder()
    decoder.dateDecodingStrategy = .custom { date in // "2026-12-31T01:30:00.000Z"
      let words = try date.singleValueContainer().decode(String.self)
      return try Date(words, strategy: Date.ISO8601FormatStyle(includingFractionalSeconds: true))
    }
    return try decoder.decode([Show].self, from: answer)
  }

  func track(_ episode: Episode) -> Track {
    Track(id: episode.id, name: title, file: episode.audioUrl)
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
