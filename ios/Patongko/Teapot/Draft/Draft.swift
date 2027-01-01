// What the teapot wrote down: a new show, or what should be different about one that's on the table.
// While it's still writing, this has the part that's there.
enum Draft: Equatable {
  case new(Written)
  case change(Show.ID, Written)
}

extension Draft: Decodable {
  private enum Key: String, CodingKey { case showId }

  init(from decoder: any Decoder) throws {
    let written = try Written(from: decoder)
    let show = try decoder.container(keyedBy: Key.self).decodeIfPresent(Show.ID.self, forKey: .showId)
    self = show.map { .change($0, written) } ?? .new(written)
  }
}

extension Written: Decodable {
  private enum Key: String, CodingKey {
    case title, searchQuery, mood, language, hosts, frequency, weekday, time, audioLength, isActive
  }

  init(from decoder: any Decoder) throws {
    let draft = try decoder.container(keyedBy: Key.self)
    func words(_ key: Key) throws -> String? { try draft.decodeIfPresent(String.self, forKey: key) }
    // The model writes null when they left it open. That's something else than not written yet.
    func wordsOrOpen(_ key: Key) throws -> String? { draft.contains(key) ? try words(key) ?? "" : nil }

    self.init(
      title: try words(.title), searchQuery: try words(.searchQuery), mood: try words(.mood),
      language: try words(.language), hosts: try words(.hosts), frequency: try words(.frequency),
      weekday: try wordsOrOpen(.weekday), time: try wordsOrOpen(.time),
      audioLength: try draft.decodeIfPresent(Int.self, forKey: .audioLength),
      isActive: try draft.decodeIfPresent(Bool.self, forKey: .isActive)
    )
  }
}
