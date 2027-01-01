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
    let answer = try await server.ask("/api/auth/app/login", .post, body: ["email": email, "password": password])
    keep(try JSONDecoder().decode(Tokens.self, from: answer))
  }

  // Makes an account, and then they're logged in right away
  func signUp(name: String, email: String, password: String) async throws {
    let person = ["name": name, "email": email, "password": password]
    let answer = try await server.ask("/api/auth/app/register", .post, body: person)
    keep(try JSONDecoder().decode(Tokens.self, from: answer))
  }

  // Logs in with Google or GitHub, or signs up if they're new. `show` opens the page and gives back the address
  // it ended at, or nothing if they closed it.
  func logIn(with provider: Provider, show: (_ page: URL) async throws -> URL?) async throws {
    let secret = LoginSecret()
    let challenge = URLQueryItem(name: "challenge", value: secret.challenge)
    guard let end = try await show(Server.page("/api/auth/\(provider.rawValue)", [challenge])) else { return }
    let proof = ["code": try LoginCode.read(from: end), "secret": secret.words]
    let answer = try await server.ask("/api/auth/app/swap-code", .post, body: proof)
    keep(try JSONDecoder().decode(Tokens.self, from: answer))
  }

  // Emails a link to choose a new password. The server doesn't say if that email has an account.
  func sendPasswordLink(to email: String) async throws {
    _ = try await server.ask("/api/auth/forgot-password", .post, body: ["email": email])
  }

  // The phone forgets the login right away, also without internet
  func logOut() async {
    let last = tokens
    forget()
    // If new tokens were just on their way, those are the ones to end
    guard let newest = (try? await renewing?.value) ?? last else { return }
    _ = try? await server.ask("/api/auth/app/logout", .post, body: ["refreshToken": newest.refreshToken])
  }

  // Deletes the whole account, and then the phone forgets it too. The server wants the email as they typed it.
  // It can take a while, because the payments and the audio files go first.
  func erase(email: String) async throws {
    _ = try await send(.delete, "/api/auth/me", ["email": email], timeout: 30)
    forget()
  }

  // Asks the server something as this person
  func ask(_ path: String) async throws -> Data {
    let answer = try await withToken { try await server.ask(path, token: $0) }
    if isLoggedIn { saved.save(answer, for: path) } // They may have logged out in the meantime
    return answer
  }

  // Sends the server something as this person, like an order, and gives back what it says to that
  func send(
    _ method: Server.Method, _ path: String, _ body: (any Encodable)?, timeout: TimeInterval = Server.patience
  ) async throws -> Data {
    let answer = try await withToken { try await server.ask(path, method, token: $0, body: body, timeout: timeout) }
    if method == .delete { saved.forget(path) } // What they threw away doesn't stay on the phone either
    return answer
  }

  // Asks something that gets its answer line by line
  func listen(_ path: String, _ body: any Encodable, timeout: TimeInterval) async throws -> Server.Lines {
    try await withToken { try await server.listen(path, token: $0, body: body, timeout: timeout) }
  }

  // What the server said the last time, also without internet
  func lastAnswer(to path: String) -> SavedAnswer? {
    saved.read(path)
  }

  private static let loggedOut = Server.Problem(status: 401, errorDescription: "Please log in again")

  // If the access token is too old, it gets new ones and tries once more. The server did nothing the first time then.
  // If the login was ended somewhere else, by a new password for example, it ends here too.
  private func withToken<Answer>(_ work: (_ accessToken: String) async throws -> Answer) async throws -> Answer {
    guard let tokens else { throw Self.loggedOut }
    do {
      return try await work(tokens.accessToken)
    } catch let problem as Server.Problem where problem.status == 401 {
      return try await work(renew(tokens).accessToken)
    }
  }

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
      let answer = try await server.ask("/api/auth/app/refresh", .post, body: ["refreshToken": old.refreshToken])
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
