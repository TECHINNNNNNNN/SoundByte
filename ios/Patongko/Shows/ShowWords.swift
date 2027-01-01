import Foundation

// What the papers say about a show. Something that this version doesn't know yet is left out.
extension Show {
  // On a bill: "Friends, Thai, 2 min"
  var style: String {
    [moodName, languageName, "\(audioLength) min"].compactMap(\.self).joined(separator: ", ")
  }

  // In your hand: "Spicy, Thai, street voices"
  var voices: String {
    [moodName, languageName, hosts == "street" ? "street voices" : nil].compactMap(\.self).joined(separator: ", ")
  }

  // "Every day, 2 minutes"
  var rhythm: String {
    let often = ["daily": "Every day", "weekly": "Every week", "monthly": "Every month"][frequency]
    return [often, "\(audioLength) minutes"].compactMap(\.self).joined(separator: ", ")
  }

  // When the next episode comes
  func next(emailConfirmed: Bool, now: Date = .now) -> String {
    if let progress { return progress.step > 0 ? "Being made now" : "About to be made" }
    if !isActive { return "Paused" }
    if !emailConfirmed { return "Next: after your email" }

    guard let date = outOfTokensUntil ?? nextTryAt ?? nextGenerationAt else { return "No day set yet" }
    return "Next: \(date.dayAndTime(now: now))"
  }

  private var moodName: String? { ["news": "News", "friends": "Friends", "spicy": "Spicy"][mood] }
  private var languageName: String? { ["english": "English", "thai": "Thai"][language] }
}

extension Show.Progress {
  // "Recording the voices, 2 minutes left". Rounded, because it's an estimate.
  var words: String {
    let steps = ["About to start", "Finding the news", "Writing the script", "Recording the voices"]
    let now = steps.indices.contains(step) ? steps[step] : "Being made now"
    guard let secondsLeft else { return now }

    let left = switch secondsLeft {
    case ..<5: "almost there"
    case ...50: "\((secondsLeft + 4) / 5 * 5) seconds left"
    case ..<90: "about a minute left"
    default: "\((secondsLeft + 30) / 60) minutes left"
    }
    return "\(now), \(left)"
  }
}
