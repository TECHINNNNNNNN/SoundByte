import Foundation
import Observation

// Someone's shows, and what happens to them while the table is open
@Observable
final class Shows {
  private(set) var all: [Show]? // Nil until we've had an answer
  private(set) var mayBeOld = false // There's probably a newer episode, but the server hasn't said so yet
  private(set) var cantLoad = false
  private(set) var emailConfirmed = true

  private let ask: (_ path: String) async throws -> Data
  private let lastAnswer: (_ path: String) -> SavedAnswer?
  private let send: (_ method: Server.Method, _ path: String, _ body: any Encodable) async throws -> Void
  @ObservationIgnored private var lastLook = Date.distantPast

  // Starts with what the server said the last time, because it can take seconds to answer
  init(
    ask: @escaping (_ path: String) async throws -> Data,
    lastAnswer: @escaping (_ path: String) -> SavedAnswer? = { _ in nil },
    send: @escaping (_ method: Server.Method, _ path: String, _ body: any Encodable) async throws -> Void = { _, _, _ in }
  ) {
    self.ask = ask
    self.lastAnswer = lastAnswer
    self.send = send
    guard let saved = lastAnswer(Self.list), let shows = try? Show.list(from: saved.data) else { return }
    all = shows
    lastLook = saved.time
    emailConfirmed = lastAnswer(Self.me).flatMap { Self.emailConfirmed(in: $0.data) } ?? true
    mayBeOld = isOld(now: .now)
  }

  func look() async {
    mayBeOld = isOld(now: .now)
    async let confirmed = isEmailConfirmed()
    do {
      try await getShows()
    } catch {
      // Not when the app closed in the middle of it
      if !Task.isCancelled { cantLoad = true }
    }
    emailConfirmed = await confirmed ?? emailConfirmed
  }

  func episodes(of show: Show.ID) -> Episodes {
    Episodes(of: show, ask: ask, lastAnswer: lastAnswer)
  }

  // When these two are done, the table already has the new show, or the change. The answer to an order can get lost on
  // the way while the order did get there. So without an answer, the table decides if it worked.
  func order(_ order: Order) async throws {
    do {
      try await send(.post, Self.list, order.ready)
      await look()
    } catch {
      // A real no. After a 500 or a 502, the order can still be there.
      if let status = (error as? Server.Problem)?.status, status < 500 { throw error }
      await look()
      if !isOnTable(order) { throw error }
    }
  }

  func isOnTable(_ order: Order) -> Bool {
    all?.contains { $0.id == order.id } ?? false
  }

  func change(_ show: Show.ID, to order: Order) async throws {
    try await send(.put, "\(Self.list)/\(show)", order.ready)
    await look()
  }

  // Sees every 5 seconds if there may be news. The server is only asked when there is.
  func keepLooking() async {
    while (try? await Task.sleep(for: .seconds(5))) != nil {
      guard let all, Self.timeToLook(all, lastLook: lastLook, now: .now) else { continue }
      try? await getShows() // Tries again in 5 seconds
    }
  }

  private func getShows() async throws {
    all = try Show.list(from: await ask(Self.list))
    mayBeOld = false
    cantLoad = false
    lastLook = .now
  }

  private func isEmailConfirmed() async -> Bool? {
    guard let answer = try? await ask(Self.me) else { return nil }
    return Self.emailConfirmed(in: answer)
  }

  private static let list = "/api/digests"
  private static let me = "/api/auth/me"

  private static func emailConfirmed(in answer: Data) -> Bool? {
    struct Me: Decodable {
      let user: User
      struct User: Decodable { let emailVerified: Bool }
    }
    return try? JSONDecoder().decode(Me.self, from: answer).user.emailVerified
  }

  // Less than a minute ago is new enough, so nothing flickers when they only switch apps
  private func isOld(now: Date) -> Bool {
    guard let all, now > lastLook + 60 else { return false }
    return Self.timeToLook(all, lastLook: lastLook, now: now)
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
