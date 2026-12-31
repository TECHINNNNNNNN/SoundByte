import Foundation

struct Episode: Equatable {
  let title: String
  let hook: String? // The line that makes you want to listen. Older episodes have none.
  let audio: URL
}

extension Episode {
  // The server sends every show with its newest episode. This takes the newest of those, like the website does.
  static func newest(in answer: Data) throws -> Episode? {
    struct Show: Decodable {
      let title: String
      let deliveries: [Delivery]
    }
    struct Delivery: Decodable {
      let audioUrl: URL
      let hook: String?
      let createdAt: String // "2026-12-31T01:30:00.000Z", so the later one is also the later word
    }

    return try JSONDecoder().decode([Show].self, from: answer)
      .flatMap { show in show.deliveries.map { (show, $0) } }
      .max { $0.1.createdAt < $1.1.createdAt }
      .map { show, delivery in Episode(title: show.title, hook: delivery.hook, audio: delivery.audioUrl) }
  }
}
