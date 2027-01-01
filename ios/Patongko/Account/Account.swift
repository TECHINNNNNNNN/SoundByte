import Foundation
import Observation

// Who's logged in on this phone
@Observable
final class Account {
  private let server: Server
  private let keychain: Keychain
  private let saved: SavedAnswers
  private var tokens: Tokens?
  @ObservationIgnored private var renewing: Task<Tokens, any Error>?

  var isLoggedIn: Bool { tokens != nil }

  init(server: Server = Server(), keychain: Keychain = Keychain(), saved: SavedAnswers = SavedAnswers()) {
    self.server = server
    self.keychain = keychain
    self.saved = saved
    tokens = keychain.read()
  }

  func logIn(email: String, password: String) async throws {
    let answer = try await server.ask("/api/auth/app/login", body: ["email": email, "password": password])
    keep(try JSONDecoder().decode(Tokens.self, from: answer))
  }

  // The phone forgets the login right away, also without internet
  func logOut() async {
    let last = tokens
    forget()
    // If new tokens were just on their way, those are the ones to end
    guard let newest = (try? await renewing?.value) ?? last else { return }
    _ = try? await server.ask("/api/auth/app/logout", body: ["refreshToken": newest.refreshToken])
  }

  // Asks the server something as this person. If the access token is too old, it gets new ones and asks once more.
  // If the login was ended somewhere else, by a new password for example, it ends here too.
  func ask(_ path: String) async throws -> Data {
    guard let tokens else { throw Self.loggedOut }
    let answer: Data
    do {
      answer = try await server.ask(path, token: tokens.accessToken)
    } catch let problem as Server.Problem where problem.status == 401 {
      answer = try await server.ask(path, token: renew(tokens).accessToken)
    }
    if isLoggedIn { saved.save(answer, for: path) } // They may have logged out in the meantime
    return answer
  }

  // What the server said the last time, also without internet
  func lastAnswer(to path: String) -> SavedAnswer? {
    saved.read(path)
  }

  private static let loggedOut = Server.Problem(status: 401, errorDescription: "Please log in again")

  // Many questions can find out at the same time that the token is too old. Only the first one gets new ones.
  private func renew(_ old: Tokens) async throws -> Tokens {
    guard let tokens else { throw Self.loggedOut }
    if tokens != old { return tokens }
    if let renewing { return try await renewing.value }

    let task = Task { try await swap(old) }
    renewing = task
    defer { renewing = nil }
    return try await task.value
  }

  // If the answer gets lost, the old ones still work, so the next question just tries again
  private func swap(_ old: Tokens) async throws -> Tokens {
    do {
      let answer = try await server.ask("/api/auth/app/refresh", body: ["refreshToken": old.refreshToken])
      let new = try JSONDecoder().decode(Tokens.self, from: answer)
      if tokens == old { keep(new) } // They may have logged out in the meantime
      return new
    } catch let problem as Server.Problem where problem.status == 401 {
      if tokens == old { forget() }
      throw problem
    }
  }

  private func keep(_ new: Tokens) {
    tokens = new
    keychain.save(new)
  }

  // Nobody who uses this phone next may see their shows
  private func forget() {
    tokens = nil
    keychain.clear()
    saved.clear()
  }
}
