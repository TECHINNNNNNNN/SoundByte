import Foundation

// What someone fills in for a show: a new one, or one they're changing. The names are the server's.
struct Order: Encodable, Equatable {
  var title = ""
  var searchQuery = "" // What it's about
  var frequency = "weekly"
  var audioLength = 5 // Minutes
  var mood = "news"
  var language = "english"
  var hosts = "classic"
  var preferredHour: Int? = 9
  var preferredMinute: Int? = 0

  // Only for a new one. What's nil isn't sent.
  var id: Show.ID? // Every press sends the same one, so the server never makes the show twice
  var timezone: String?
  var rightAway: Bool? // Make the first episode now, instead of at the chosen time
}

extension Order {
  static func new(language: String? = Locale.preferredLanguages.first, timeZone: TimeZone = .current) -> Order {
    let speaksThai = language.map { Locale(identifier: $0).language.languageCode == .thai } ?? false
    let isThai = speaksThai || timeZone.identifier == "Asia/Bangkok"
    return Order(
      language: isThai ? "thai" : "english",
      id: UUID().uuidString.lowercased(), timezone: timeZone.identifier, rightAway: true
    )
  }

  init(for show: Show) {
    // Without a date it starts when they confirm their email, and that sets the time
    let hasTime = show.nextGenerationAt != nil
    self.init(
      title: show.title, searchQuery: show.searchQuery, frequency: show.frequency, audioLength: show.audioLength,
      mood: show.mood, language: show.language, hosts: show.hosts,
      preferredHour: hasTime ? show.preferredHour : nil, preferredMinute: hasTime ? show.preferredMinute : nil
    )
  }

  // The way it's sent
  var ready: Order {
    var order = self
    order.title = title.trimmingCharacters(in: .whitespaces)
    order.searchQuery = searchQuery.trimmingCharacters(in: .whitespaces)
    if language != "thai" { order.hosts = "classic" } // The street hosts only speak Thai
    return order
  }
}
