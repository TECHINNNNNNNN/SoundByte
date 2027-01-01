// What the slip under the telephone says. It's only there when something needs you, and it says one thing at a time.
enum Note: String {
  case cantLoad = "Can't get your shows"
  case cantPlay = "It won't play right now"
  case episodeFailed = "An episode didn't work"
  case confirmEmail = "Confirm your email"
  case cardDeclined = "Your card didn't work"
  case nothingLeft = "Nothing left this month"
  case notEnough = "Not enough for all shows"

  // What you can do about it
  var act: String? {
    switch self {
    case .cantLoad: "Try again"
    case .episodeFailed, .cardDeclined: "See why"
    case .confirmEmail: "Send a new link"
    default: nil
    }
  }

  static func pick(
    cantLoad: Bool, cantPlay: Bool, episodeFailed: Bool, emailConfirmed: Bool, cardDeclined: Bool, shows: [Show]
  ) -> Note? {
    if cantLoad { return .cantLoad }
    if cantPlay { return .cantPlay }
    if episodeFailed { return .episodeFailed }
    if !emailConfirmed { return .confirmEmail }
    if cardDeclined { return .cardDeclined }

    let waiting = shows.filter { $0.outOfTokensUntil != nil }.count
    if waiting == 0 { return nil }
    return waiting == shows.filter(\.isActive).count ? .nothingLeft : .notEnough
  }
}
