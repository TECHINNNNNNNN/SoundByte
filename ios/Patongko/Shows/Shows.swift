import Foundation
import Observation

// Someone's shows, and what happens to them while the table is open
@Observable
final class Shows {
  private(set) var mayBeOld = false // There's probably a newer episode, but the server hasn't said so yet
  private(set) var cantLoad = false
  private(set) var emailConfirmed = true
  private(set) var failed: Failure? // The last episode that didn't work, until they've read why

  struct Failure: Equatable {
    let show: Show.ID
    let reason: String
  }

  private let ask: Server.Ask
  private let lastAnswer: (_ path: String) -> SavedAnswer?
  private let send: Server.Send
  private var seen: [Show]? // As the server said it
  private var asked: [Show.ID: Show] = [:] // They pressed "Make one now" on these, and this is how they were then
  @ObservationIgnored private var lastLook = Date.distantPast

  // Starts with what the server said the last time, because it can take seconds to answer
  init(
    ask: @escaping Server.Ask, lastAnswer: @escaping (_ path: String) -> SavedAnswer? = { _ in nil },
    send: @escaping Server.Send = { _, _, _, _ in Data() }
  ) {
    self.ask = ask
    self.lastAnswer = lastAnswer
    self.send = send
    guard let saved = lastAnswer(Self.list), let shows = try? Show.list(from: saved.data) else { return }
    seen = shows
    lastLook = saved.time
    emailConfirmed = lastAnswer(Self.me).flatMap { Self.emailConfirmed(in: $0.data) } ?? true
    mayBeOld = isOld(now: .now)
  }

  // Nil until we've had an answer. After "Make one now" an episode is being made right away, also before the server
  // says so, until there's something new to hear.
  var all: [Show]? {
    seen?.map { show in
      guard let before = asked[show.id], show.progress == nil, !show.hasNewEpisode(since: before) else { return show }
      var making = show
      making.progress = Show.Progress(step: 1, secondsLeft: nil)
      return making
    }
  }

  func look() async {
    mayBeOld = isOld(now: .now)
    async let confirmed = isEmailConfirmed()
    await lookAtShows()
    emailConfirmed = await confirmed ?? emailConfirmed
  }

  // Sees every 5 seconds if there may be news. The server is only asked when there is.
  func keepLooking() async {
    while (try? await Task.sleep(for: .seconds(5))) != nil {
      guard let all, all.timeToLook(lastLook: lastLook, now: .now) else { continue }
      try? await getShows() // Tries again in 5 seconds
    }
  }

  func episodes(of show: Show.ID) -> Episodes {
    Episodes(of: show, ask: ask, lastAnswer: lastAnswer, send: send)
  }

  // When this is done, the table already has the new show. The answer to an order can get lost on the way while the
  // order did get there. So without an answer, the table decides if it worked.
  func order(_ order: Order) async throws {
    do {
      _ = try await send(.post, Self.list, order.ready, Server.patience)
      await lookAtShows()
    } catch {
      if (error as? Server.Problem)?.isNo == true { throw error }
      await lookAtShows()
      if !isOnTable(order) { throw error }
    }
  }

  func isOnTable(_ order: Order) -> Bool {
    seen?.contains { $0.id == order.id } ?? false
  }

  // The server may get these four twice, that does no harm. So without an answer, people just press again.
  func change(_ show: Show.ID, to order: Order) async throws {
    try await put(order.ready, to: show)
  }

  func save(_ change: Change, to show: Show.ID) async throws {
    try await put(change, to: show)
  }

  // Pauses a show, or starts it again
  func turn(_ show: Show.ID, on isActive: Bool) async throws {
    try await put(Change(isActive: isActive), to: show)
  }

  func throwAway(_ show: Show.ID) async throws {
    do {
      _ = try await send(.delete, "\(Self.list)/\(show)", nil, Server.patience)
    } catch let problem as Server.Problem where problem.status == 404 {} // It was gone already
    seen?.removeAll { $0.id == show }
    if failed?.show == show { failed = nil }
  }

  // Makes an extra episode. The server only answers when it's ready, and that takes minutes. Meanwhile, looking every 5
  // seconds says how far it is. If the phone gets locked, the answer is lost, and then the table says if it worked.
  func makeOne(of id: Show.ID) async {
    guard let before = show(id) else { return }
    failed = nil
    asked[id] = before
    defer { asked[id] = nil }

    do {
      _ = try await send(.post, "\(Self.list)/\(id)/generate", nil, 600)
      await lookAtShows()
    } catch {
      await lookAtShows()
      guard let now = show(id) else { return } // They threw it away meanwhile
      let isComing = now.progress != nil || now.hasNewEpisode(since: before)
      if isComing, (error as? Server.Problem)?.isNo != true { return }
      failed = Failure(show: id, reason: error.localizedDescription)
    }
  }

  func forgetFailed() {
    failed = nil
  }

  private func put(_ change: any Encodable, to show: Show.ID) async throws {
    _ = try await send(.put, "\(Self.list)/\(show)", change, Server.patience)
    await lookAtShows()
  }

  private func show(_ id: Show.ID) -> Show? {
    seen?.first { $0.id == id }
  }

  private func lookAtShows() async {
    do {
      try await getShows()
    } catch {
      // Not when the app closed in the middle of it
      if !Task.isCancelled { cantLoad = true }
    }
  }

  private func getShows() async throws {
    let latest = try Show.list(from: await ask(Self.list))
    if let show = latest.first(where: hasFailed), let next = show.nextTryAt ?? show.nextGenerationAt {
      let reason = "We couldn't make the last episode. Next try: \(next.dayAndTime())."
      failed = Failure(show: show.id, reason: reason)
    }
    seen = latest
    mayBeOld = false
    cantLoad = false
    lastLook = .now
  }

  // "Make one now" has its own messages
  private func hasFailed(_ now: Show) -> Bool {
    guard asked[now.id] == nil, let before = show(now.id) else { return false }
    return now.justFailed(since: before)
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
    guard let seen, now > lastLook + 60 else { return false }
    return seen.timeToLook(lastLook: lastLook, now: now)
  }
}
