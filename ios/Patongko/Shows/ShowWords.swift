import Foundation

// What a bill says about a show
extension Show {
  // "Friends, Thai, 2 min". A mood or language that this version doesn't know yet is left out.
  var style: String {
    let moods = ["news": "News", "friends": "Friends", "spicy": "Spicy"]
    let languages = ["english": "English", "thai": "Thai"]
    return [moods[mood], languages[language], "\(audioLength) min"].compactMap(\.self).joined(separator: ", ")
  }

  // When the next episode comes
  func next(emailConfirmed: Bool, now: Date = .now) -> String {
    if let progress { return progress.step > 0 ? "Being made now" : "About to be made" }
    if !isActive { return "Paused" }
    if !emailConfirmed { return "Next: after your email" }

    guard let date = outOfTokensUntil ?? nextTryAt ?? nextGenerationAt else { return "No day set yet" }
    return "Next: \(date.dayAndTime(now: now))"
  }
}
