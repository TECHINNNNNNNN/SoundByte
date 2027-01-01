// Only what's different about a show, in the server's names. What's nil isn't sent, and stays as it is.
struct Change: Encodable, Equatable {
  var title: String?
  var searchQuery: String?
  var mood: String?
  var language: String?
  var hosts: String?
  var frequency: String?
  var weekday: String?
  var preferredHour: Int?
  var preferredMinute: Int?
  var audioLength: Int?
  var isActive: Bool?
}

extension Change {
  init(from was: Written, to now: Written) {
    func new<Value: Equatable>(_ part: KeyPath<Written, Value?>) -> Value? {
      now[keyPath: part] == was[keyPath: part] ? nil : now[keyPath: part]
    }
    let clock = new(\.time) == nil ? nil : now.clock
    self.init(
      title: new(\.title), searchQuery: new(\.searchQuery), mood: new(\.mood), language: new(\.language),
      hosts: new(\.hosts), frequency: new(\.frequency), weekday: new(\.weekday), preferredHour: clock?.hour,
      preferredMinute: clock?.minute, audioLength: new(\.audioLength), isActive: new(\.isActive)
    )
  }

  var isEmpty: Bool { self == Change() }

  // What the button does, in the same words as on the show's own paper
  var button: String {
    if self == Change(isActive: false) { return "Pause the show" }
    return self == Change(isActive: true) ? "Start it again" : "Save the changes"
  }
}
