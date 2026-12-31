import Foundation
import Observation

// Someone's shows, and what happens to them while the table is open
@Observable
final class Shows {
  private(set) var all: [Show]? // Nil until we've had an answer
  private(set) var cantLoad = false
  private(set) var emailConfirmed = true

  private let ask: (_ path: String) async throws -> Data
  @ObservationIgnored private var lastLook = Date.distantPast

  init(ask: @escaping (_ path: String) async throws -> Data) {
    self.ask = ask
  }

  func look() async {
    async let confirmed = isEmailConfirmed()
    do {
      try await getShows()
    } catch {
      // Not when the app closed in the middle of it
      if !Task.isCancelled { cantLoad = true }
    }
    emailConfirmed = await confirmed ?? emailConfirmed
  }

  // Sees every 5 seconds if there may be news. The server is only asked when there is.
  func keepLooking() async {
    while (try? await Task.sleep(for: .seconds(5))) != nil {
      guard let all, Self.timeToLook(all, lastLook: lastLook, now: .now) else { continue }
      try? await getShows() // Tries again in 5 seconds
    }
  }

  private func getShows() async throws {
    all = try Show.list(from: await ask("/api/digests"))
    cantLoad = false
    lastLook = .now
  }

  private func isEmailConfirmed() async -> Bool? {
    struct Me: Decodable {
      let user: User
      struct User: Decodable { let emailVerified: Bool }
    }
    guard let answer = try? await ask("/api/auth/me") else { return nil }
    return try? JSONDecoder().decode(Me.self, from: answer).user.emailVerified
  }

  // There may be news while an episode is being made, and when one has come due since the last time
  static func timeToLook(_ shows: [Show], lastLook: Date, now: Date) -> Bool {
    let start = 2.0 // Gives the server a moment to start the episode
    let clockError = 30.0 // Keeps asking this long, in case this phone's clock is ahead

    return shows.contains { show in
      if show.progress != nil { return true }
      guard show.isActive, let due = show.nextTryAt ?? show.nextGenerationAt else { return false }
      return now >= due + start && lastLook < due + clockError
    }
  }
}
