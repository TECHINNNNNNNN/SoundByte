// Something to pick for a show, and what to expect from it
struct Option<ID: Hashable>: Identifiable {
  let id: ID // What the server calls it
  let name: String
  var hint: String?
}

// The website has the same list in its showStyles.ts, and the server in its showStyles.js
enum Options {
  static let moods = [
    Option(id: "news", name: "News", hint: "The host asks, the guest explains. Several stories in each episode."),
    Option(id: "friends", name: "Friends", hint: "Two old friends and one true story. Relaxed and funny."),
    Option(id: "spicy", name: "Spicy", hint: "One true story, and she holds nothing back. Has some rude words."),
  ]
  static let languages = [Option(id: "english", name: "English"), Option(id: "thai", name: "Thai")]
  static let hosts = [
    Option(id: "classic", name: "Classic", hint: "Clear and friendly, like on the radio."),
    Option(id: "street", name: "Street", hint: "Rough and laid-back, like friends at a food stall. Thai only."),
  ]
  static let frequencies = [
    Option(id: "daily", name: "day"), Option(id: "weekly", name: "week"), Option(id: "monthly", name: "month"),
  ]
  static let minutes = [2, 5, 10].map { Option(id: $0, name: "\($0)") }
  static let first = [Option(id: true, name: "right away"), Option(id: false, name: "at a set time")]
}

extension [Option<String>] {
  func name(of id: String) -> String? { first { $0.id == id }?.name }
}
