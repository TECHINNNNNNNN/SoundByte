// What the slip under the telephone says. It's only there when something needs you, and it says one thing at a time.
enum Note: String {
  case cantLoad = "Can't get your shows"
  case cantPlay = "It won't play right now"
  case confirmEmail = "Confirm your email"
  case nothingLeft = "Nothing left this month"
  case notEnough = "Not enough for all shows"

  static func pick(cantLoad: Bool, cantPlay: Bool, emailConfirmed: Bool, shows: [Show]) -> Note? {
    if cantLoad { return .cantLoad }
    if cantPlay { return .cantPlay }
    if !emailConfirmed { return .confirmEmail }

    let waiting = shows.filter { $0.outOfTokensUntil != nil }.count
    if waiting == 0 { return nil }
    return waiting == shows.filter(\.isActive).count ? .nothingLeft : .notEnough
  }
}
