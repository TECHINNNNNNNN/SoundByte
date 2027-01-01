import Foundation
import Observation

// Every episode of one show. They're only asked for when someone opens the list.
@Observable
final class Episodes {
  private(set) var all: [Episode]? // Nil until we've had an answer
  private(set) var cantLoad = false

  private let path: String
  private let ask: Server.Ask
  private let send: Server.Send

  init(
    of show: Show.ID, ask: @escaping Server.Ask, lastAnswer: (_ path: String) -> SavedAnswer?,
    send: @escaping Server.Send = { _, _, _, _ in Data() }
  ) {
    path = "/api/digests/\(show)"
    self.ask = ask
    self.send = send
    all = lastAnswer(path).flatMap { try? Show.one(from: $0.data).deliveries }
  }

  func look() async {
    do {
      all = try Show.one(from: await ask(path)).deliveries
      cantLoad = false
    } catch {
      if !Task.isCancelled { cantLoad = true } // Not when they put the paper away in the middle of it
    }
  }

  func throwAway(_ episode: Episode.ID) async throws {
    do {
      _ = try await send(.delete, "/api/digests/audio/\(episode)", nil, Server.patience)
    } catch let problem as Server.Problem where problem.status == 404 {} // It was gone already
    all?.removeAll { $0.id == episode }
  }
}
