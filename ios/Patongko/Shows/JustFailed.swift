import Foundation

extension Show {
  // Whether an episode was being made the last time we looked, and stopped without anything new to hear.
  // Not when the show was paused meanwhile or there's nothing left this month: the table already says so.
  // And not when another try can still bring it on time.
  func justFailed(since before: Show, now: Date = .now) -> Bool {
    let stopped = before.progress != nil && progress == nil && !hasNewEpisode(since: before)
    guard stopped, isActive, outOfTokensUntil == nil, let due = nextGenerationAt else { return false }

    let halfHour = 30.0 * 60 // How early the server starts making an episode
    let canBeOnTime = nextTryAt == nil && due > now && due <= now + halfHour
    return !canBeOnTime
  }
}
