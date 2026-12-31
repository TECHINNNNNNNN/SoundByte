import SwiftUI

// Who's logged in on this phone
@Observable
final class Account {
  private let server: Server
  private let keychain: Keychain
  private var tokens: Tokens?
  @ObservationIgnored private var renewing: Task<Tokens, any Error>?

  var isLoggedIn: Bool { tokens != nil }

  init(server: Server = Server(), keychain: Keychain = Keychain()) {
    self.server = server
    self.keychain = keychain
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

  // Finds out if the login was ended somewhere else, by a new password for example.
  // Without internet they simply stay logged in.
  func check() async {
    _ = try? await ask("/api/auth/me")
  }

  // Asks the server something as this person. If the access token is too old, it gets new ones and asks once more.
  func ask(_ path: String, body: [String: String]? = nil) async throws -> Data {
    guard let tokens else { throw Self.loggedOut }
    do {
      return try await server.ask(path, token: tokens.accessToken, body: body)
    } catch let problem as Server.Problem where problem.status == 401 {
      return try await server.ask(path, token: renew(tokens).accessToken, body: body)
    }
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

  private func swap(_ old: Tokens) async throws -> Tokens {
    // The old ones die 30 seconds after the swap. So if they lock the phone right now, iOS lets us finish first.
    let extraTime = UIApplication.shared.beginBackgroundTask()
    defer { UIApplication.shared.endBackgroundTask(extraTime) }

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

  private func forget() {
    tokens = nil
    keychain.clear()
  }
}
