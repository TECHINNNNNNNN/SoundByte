import Foundation
import Observation

// Every episode of one show. They're only asked for when someone opens the list.
@Observable
final class Episodes {
  private(set) var all: [Episode]? // Nil until we've had an answer
  private(set) var cantLoad = false

  private let path: String
  private let ask: (_ path: String) async throws -> Data

  init(
    of show: Show.ID, ask: @escaping (_ path: String) async throws -> Data, lastAnswer: (_ path: String) -> SavedAnswer?
  ) {
    path = "/api/digests/\(show)"
    self.ask = ask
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
}
