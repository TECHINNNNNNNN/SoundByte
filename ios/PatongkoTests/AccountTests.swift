import Foundation
import Testing
@testable import Patongko

// Plays our server: "a1" and "r1" are the first tokens, "a2" and "r2" the next ones
private final class PretendServer {
  var goodAccess = "a1"
  var goodRefresh = "r1"
  var isOffline = false
  var asked: [String] = []
  // Something to do while the new tokens are on their way
  var duringRefresh: () async -> Void = {}

  func answer(_ request: URLRequest) async throws -> (Data, URLResponse) {
    let path = request.url!.lastPathComponent
    let body = request.httpBody.flatMap { try? JSONDecoder().decode([String: String].self, from: $0) } ?? [:]
    asked.append((request.httpMethod == "PUT" ? "PUT " : "") + path + (body["refreshToken"].map { " \($0)" } ?? ""))
    await Task.yield()
    if isOffline { throw URLError(.notConnectedToInternet) }

    switch path {
    case "login":
      return body["password"] == "right" ? reply(200, tokens("1")) : reply(401, ["message": "Wrong email or password"])
    case "register":
      return body["email"] == "ann@test.example"
        ? reply(409, ["message": "This email already has an account."]) : reply(201, tokens("1"))
    case "forgot-password":
      return reply(200, ["message": "If that email has an account, we've sent it a link."])
    case "refresh":
      await duringRefresh()
      guard body["refreshToken"] == goodRefresh else { return reply(401, ["message": "Please log in again"]) }
      (goodAccess, goodRefresh) = ("a2", "r2")
      return reply(200, tokens("2"))
    case "logout":
      return reply(200, ["message": "Logged out successfully"])
    default:
      let isGood = request.value(forHTTPHeaderField: "Authorization") == "Bearer \(goodAccess)"
      return isGood ? reply(200, ["hello": "ann"]) : reply(401, ["message": "Please log in again"])
    }
  }

  private func tokens(_ number: String) -> [String: String] {
    ["accessToken": "a" + number, "refreshToken": "r" + number]
  }

  private func reply(_ status: Int, _ body: [String: String]) -> (Data, URLResponse) {
    let url = URL(string: "https://test.example")!
    return (try! JSONEncoder().encode(body), HTTPURLResponse(url: url, statusCode: status, httpVersion: nil, headerFields: nil)!)
  }
}

final class AccountTests {
  private let server = PretendServer()
  private let keychain = Keychain(name: "test-\(UUID())")
  private let saved = SavedAnswers(folder: .temporaryDirectory.appending(path: "test-\(UUID())"))

  // Like opening the app: it only knows what the phone kept
  private func openApp() -> Account {
    Account(server: Server(send: server.answer), keychain: keychain, saved: saved)
  }

  private func loggedIn() async throws -> Account {
    let account = openApp()
    try await account.logIn(email: "ann@test.example", password: "right")
    return account
  }

  isolated deinit {
    keychain.clear()
    saved.clear()
  }

  @Test func remembersTheLastAnswerUntilTheyLogOut() async throws {
    let answer = try await loggedIn().ask("/api/digests")
    server.isOffline = true
    let account = openApp()
    _ = try? await account.ask("/api/digests")
    #expect(account.lastAnswer(to: "/api/digests")?.data == answer)

    await account.logOut()
    #expect(openApp().lastAnswer(to: "/api/digests") == nil)
  }

  @Test func anAnswerThatComesAfterLoggingOutIsNotKept() async throws {
    let account = try await loggedIn()
    async let answer = account.ask("/api/digests")
    while server.asked.last != "digests" { await Task.yield() }
    await account.logOut()
    _ = try? await answer
    #expect(account.lastAnswer(to: "/api/digests") == nil)
  }

  @Test func staysLoggedInAfterClosingTheApp() async throws {
    #expect(!openApp().isLoggedIn)
    _ = try await loggedIn()
    #expect(openApp().isLoggedIn)
  }

  @Test func aWrongPasswordSaysSo() async {
    let account = openApp()
    let problem = await #expect(throws: Server.Problem.self) {
      try await account.logIn(email: "ann@test.example", password: "wrong")
    }
    #expect(problem?.localizedDescription == "Wrong email or password")
    #expect(!account.isLoggedIn)
  }

  @Test func signingUpLogsThemIn() async throws {
    try await openApp().signUp(name: "Ben", email: "ben@test.example", password: "long enough")
    #expect(keychain.read() == Tokens(accessToken: "a1", refreshToken: "r1"))
  }

  @Test func anEmailThatIsTakenSaysSo() async {
    let account = openApp()
    let problem = await #expect(throws: Server.Problem.self) {
      try await account.signUp(name: "Ann", email: "ann@test.example", password: "long enough")
    }
    #expect(problem?.localizedDescription == "This email already has an account." && !account.isLoggedIn)
  }

  @Test func askingForANewPasswordDoesNotLogThemIn() async throws {
    let account = openApp()
    try await account.sendPasswordLink(to: "ann@test.example")
    #expect(server.asked == ["forgot-password"] && !account.isLoggedIn)
  }

  @Test func getsNewTokensWhenTheOldOnesRanOut() async throws {
    let account = try await loggedIn()
    server.goodAccess = "ran out"
    _ = try await account.ask("/api/auth/me")
    #expect(server.asked == ["login", "me", "refresh r1", "me"])
    #expect(keychain.read() == Tokens(accessToken: "a2", refreshToken: "r2"))
  }

  @Test func sendingGetsNewTokensTooAndKeepsNoAnswer() async throws {
    let account = try await loggedIn()
    server.goodAccess = "ran out"
    _ = try await account.send(.put, "/api/digests/s", ["title": "News"])
    #expect(server.asked == ["login", "PUT s", "refresh r1", "PUT s"])
    #expect(account.lastAnswer(to: "/api/digests/s") == nil)
  }

  @Test func whatTheyThrowAwayIsGoneFromThePhoneToo() async throws {
    let account = try await loggedIn()
    _ = try await account.ask("/api/conversations/t")
    #expect(account.lastAnswer(to: "/api/conversations/t") != nil)
    _ = try await account.send(.delete, "/api/conversations/t", nil)
    #expect(account.lastAnswer(to: "/api/conversations/t") == nil)
  }

  @Test func listensWithNewTokensWhenTheOldOnesRanOut() async throws {
    var tokens: [String?] = []
    let listening = Server(send: server.answer) { [server] request in
      tokens.append(request.value(forHTTPHeaderField: "Authorization"))
      let isGood = tokens.last == "Bearer \(server.goodAccess)"
      let lines = isGood ? [#"{"id":"a"}"#, #"{"done":true}"#] : [#"{"message":"Please log in again"}"#]
      let response = HTTPURLResponse(url: request.url!, statusCode: isGood ? 200 : 401, httpVersion: nil, headerFields: nil)!
      return (Server.Lines { stream in
        for line in lines { stream.yield(Data(line.utf8)) }
        stream.finish()
      }, response)
    }
    let account = Account(server: listening, keychain: keychain, saved: saved)
    try await account.logIn(email: "ann@test.example", password: "right")
    server.goodAccess = "ran out"

    var count = 0
    for try await _ in try await account.listen("/api/ai/answer", ["message": "Gold?"], timeout: 20) { count += 1 }
    #expect(count == 2 && tokens == ["Bearer a1", "Bearer a2"])
  }

  @Test func aNoToAQuestionComesWithItsReason() async throws {
    let full = Server(send: server.answer) { request in
      let response = HTTPURLResponse(url: request.url!, statusCode: 403, httpVersion: nil, headerFields: nil)!
      return (Server.Lines { stream in
        stream.yield(Data(#"{"error":"Not enough left"}"#.utf8))
        stream.finish()
      }, response)
    }
    let account = Account(server: full, keychain: keychain, saved: saved)
    try await account.logIn(email: "ann@test.example", password: "right")
    let problem = await #expect(throws: Server.Problem.self) {
      _ = try await account.listen("/api/ai/answer", ["message": "Gold?"], timeout: 20)
    }
    #expect(problem?.localizedDescription == "Not enough left" && problem?.status == 403)
  }

  @Test func threeQuestionsAtOnceGetNewTokensOnlyOnce() async throws {
    let account = try await loggedIn()
    server.goodAccess = "ran out"
    async let one = account.ask("/api/one")
    async let two = account.ask("/api/two")
    async let three = account.ask("/api/three")
    _ = try await (one, two, three)
    #expect(server.asked.filter { $0.hasPrefix("refresh") } == ["refresh r1"])
  }

  @Test func aLoginEndedSomewhereElseEndsHereToo() async throws {
    let account = try await loggedIn()
    (server.goodAccess, server.goodRefresh) = ("ended", "ended")
    _ = try? await account.ask("/api/digests")
    #expect(!account.isLoggedIn)
    #expect(keychain.read() == nil)
  }

  @Test func withoutInternetTheyStayLoggedIn() async throws {
    let account = try await loggedIn()
    server.isOffline = true
    _ = try? await account.ask("/api/digests")
    #expect(account.isLoggedIn)
  }

  @Test func loggingOutWorksWithoutInternet() async throws {
    let account = try await loggedIn()
    server.isOffline = true
    await account.logOut()
    #expect(!account.isLoggedIn)
    #expect(keychain.read() == nil)
  }

  @Test func thePhoneForgetsAnAccountOnlyWhenTheServerErasedIt() async throws {
    let account = try await loggedIn()
    _ = try await account.ask("/api/digests")
    server.isOffline = true
    await #expect(throws: Server.Problem.self) { try await account.erase(email: "ann@test.example") }
    #expect(account.isLoggedIn)

    server.isOffline = false
    try await account.erase(email: "ann@test.example")
    #expect(!account.isLoggedIn && keychain.read() == nil && account.lastAnswer(to: "/api/digests") == nil)
  }

  @Test func loggingOutEndsTheTokensThatWereOnTheirWay() async throws {
    let account = try await loggedIn()
    server.goodAccess = "ran out"
    var loggingOut: Task<Void, Never>?
    server.duringRefresh = {
      loggingOut = Task { await account.logOut() }
      while account.isLoggedIn { await Task.yield() }
    }
    _ = try? await account.ask("/api/digests")
    await loggingOut?.value
    #expect(!account.isLoggedIn)
    #expect(keychain.read() == nil)
    #expect(server.asked.contains("logout r2"))
  }
}
