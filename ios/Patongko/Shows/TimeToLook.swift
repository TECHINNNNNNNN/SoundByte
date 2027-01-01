import Foundation

extension [Show] {
  // There may be news while an episode is being made, and when one has come due since the last time
  func timeToLook(lastLook: Date, now: Date) -> Bool {
    let start = 2.0 // Gives the server a moment to start the episode
    let clockError = 30.0 // Keeps asking this long, in case this phone's clock is ahead

    return contains { show in
      if show.progress != nil { return true }
      guard show.isActive, let due = show.nextTryAt ?? show.nextGenerationAt else { return false }
      return now >= due + start && lastLook < due + clockError
    }
  }
}
