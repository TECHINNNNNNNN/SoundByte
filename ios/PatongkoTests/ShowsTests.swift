import Foundation
import Testing
@testable import Patongko

struct ShowsTests {
  // A server that says what we want
  private final class Pretend {
    var answers = ["/api/digests": "[]", "/api/auth/me": #"{ "user": { "emailVerified": true } }"#]
    var sent: [String] = []
    var whenSent: () async throws -> Void = {}

    func ask(_ path: String) throws -> Data {
      guard let answer = answers[path] else { throw URLError(.notConnectedToInternet) }
      return Data(answer.utf8)
    }

    func send(_ method: Server.Method, _ path: String, _ body: (any Encodable)?, _ timeout: TimeInterval) async throws -> Data {
      let words = try body.map { String(decoding: try JSONEncoder().encode($0), as: UTF8.self) } ?? ""
      sent.append("\(method.rawValue) \(path) \((body as? Order)?.title ?? words)".trimmingCharacters(in: .whitespaces))
      try await whenSent()
      return Data()
    }

    func has(_ shows: String...) { answers["/api/digests"] = "[\(shows.joined(separator: ","))]" }
  }

  // One show, the way the server sends it. Its episodes are only numbers here: the day each one came.
  private func show(
    _ id: String = "s", isActive: Bool = true, next: Date? = nil, step: Int? = nil, episodes: [Int] = []
  ) -> String {
    let date = Date.ISO8601FormatStyle(includingFractionalSeconds: true)
    let newest = episodes.max().map {
      #"{ "id": "e\#($0)", "audioUrl": "https://test.example/\#($0).mp3", "createdAt": "2026-12-0\#($0)T02:00:00.000Z" }"#
    }
    return """
      { "id": "\(id)", "title": "\(id)", "searchQuery": "", "frequency": "daily", "audioLength": 2, "mood": "news",
        "language": "thai", "hosts": "classic", "preferredHour": 9, "preferredMinute": 0,
        "timezone": "Asia/Bangkok", "isActive": \(isActive),
        "nextGenerationAt": \(next.map { "\"\($0.formatted(date))\"" } ?? "null"),
        "progress": \(step.map { #"{ "step": \#($0), "secondsLeft": 40 }"# } ?? "null"),
        "deliveries": [\(newest ?? "")], "_count": { "deliveries": \(episodes.count) } }
      """
  }

  private func table(_ server: Pretend) async -> Shows {
    let shows = Shows(ask: server.ask, send: server.send)
    await shows.look()
    return shows
  }

  private let lost = Server.Problem(errorDescription: "Can't connect")

  @Test func looksAtTheShowsAndTheEmail() async {
    let server = Pretend()
    let shows = Shows(ask: server.ask)
    #expect(shows.all == nil)

    server.answers["/api/auth/me"] = #"{ "user": { "emailVerified": false } }"#
    await shows.look()
    #expect(shows.all?.isEmpty == true)
    #expect(!shows.cantLoad && !shows.emailConfirmed)
  }

  @Test func withoutInternetItSaysSoAndKeepsWhatItHad() async {
    let server = Pretend()
    let shows = await table(server)

    server.answers = [:]
    await shows.look()
    #expect(shows.cantLoad && shows.all != nil && shows.emailConfirmed)

    server.answers["/api/digests"] = "[]"
    await shows.look()
    #expect(!shows.cantLoad)
  }

  // Opens the app with an answer from some time ago, about one show
  private func open(_ server: Pretend, answeredAgo: TimeInterval, nextIn: TimeInterval) -> Shows {
    let now = Date.now
    let saved = [
      "/api/digests": "[\(show("Old", next: now + nextIn))]",
      "/api/auth/me": #"{ "user": { "emailVerified": false } }"#,
    ]
    return Shows(ask: server.ask) { path in
      saved[path].map { SavedAnswer(data: Data($0.utf8), time: now - answeredAgo) }
    }
  }

  @Test func startsWithTheLastAnswerUntilTheNewOneComes() async {
    let server = Pretend()
    let shows = open(server, answeredAgo: 3600, nextIn: 3600)
    #expect(shows.all?.map(\.title) == ["Old"] && !shows.emailConfirmed)
    #expect(!shows.mayBeOld) // Nothing has come due since then

    await shows.look()
    #expect(shows.all?.isEmpty == true && shows.emailConfirmed)
  }

  @Test func knowsWhenThereIsProbablyANewerEpisode() async {
    let server = Pretend()
    let shows = open(server, answeredAgo: 3600, nextIn: -600)
    #expect(shows.mayBeOld)

    let answers = server.answers
    server.answers = [:]
    await shows.look()
    #expect(shows.mayBeOld && shows.cantLoad && shows.all?.count == 1)

    server.answers = answers
    await shows.look()
    #expect(!shows.mayBeOld && !shows.cantLoad)

    #expect(!open(server, answeredAgo: 30, nextIn: -10).mayBeOld) // They only switched apps
  }

  @Test func sendsWhatTheyDoAndThenLooksAgain() async throws {
    let server = Pretend()
    let shows = Shows(ask: server.ask, send: server.send)
    try await shows.order(Order(title: " Football "))
    #expect(shows.all != nil) // It looked, so the new show is on the table

    try await shows.change("s", to: Order(title: "News"))
    try await shows.turn("s", on: false)
    #expect(server.sent == ["POST /api/digests Football", "PUT /api/digests/s News", #"PUT /api/digests/s {"isActive":false}"#])
  }

  @Test func whenSendingFailsItSaysWhy() async {
    let server = Pretend()
    server.has(show())
    let shows = await table(server)
    server.whenSent = { throw lost }
    await #expect(throws: Server.Problem.self) { try await shows.order(Order()) }
    await #expect(throws: Server.Problem.self) { try await shows.change("s", to: Order()) }
    await #expect(throws: Server.Problem.self) { try await shows.turn("s", on: false) }
    await #expect(throws: Server.Problem.self) { try await shows.throwAway("s") }
    #expect(shows.all?.count == 1)
  }

  // The server saves the order, and then the phone loses its connection, or only gets a 502 from the host
  @Test(arguments: [nil, 502])
  func whenOnlyTheAnswerGetsLostTheOrderStillWorked(status: Int?) async throws {
    let server = Pretend()
    let shows = Shows(ask: server.ask, send: server.send)
    server.whenSent = {
      server.has(show())
      throw Server.Problem(status: status, errorDescription: "Can't connect")
    }

    try await shows.order(Order(id: "s"))
    #expect(shows.isOnTable(Order(id: "s")) && !shows.isOnTable(Order(id: "t")))
    await #expect(throws: Server.Problem.self) { try await shows.order(Order(id: "t")) }
  }

  @Test func whenTheServerSaysNoItIsANo() async {
    let server = Pretend()
    let shows = Shows(ask: server.ask, send: server.send)
    server.whenSent = { throw Server.Problem(status: 403, errorDescription: "No room") }
    await #expect(throws: Server.Problem.self) { try await shows.order(.new()) }
    #expect(shows.all == nil) // Nothing to look for then
  }

  // The second time it says 404, because the first time worked and only the answer got lost
  @Test(arguments: [nil, 404])
  func aShowTheyThrowAwayIsGoneRightAway(status: Int?) async throws {
    let server = Pretend()
    server.has(show("s"), show("t"))
    let shows = await table(server)
    if let status { server.whenSent = { throw Server.Problem(status: status, errorDescription: "Not here") } }

    try await shows.throwAway("s")
    #expect(shows.all?.map(\.id) == ["t"] && server.sent == ["DELETE /api/digests/s"])
  }

  @Test func anExtraEpisodeIsBeingMadeFromTheMomentTheyPress() async {
    let server = Pretend()
    server.has(show(episodes: [1]))
    let shows = await table(server)
    #expect(shows.all?.first?.progress == nil)

    server.whenSent = {
      #expect(shows.all?.first?.progress?.step == 1) // Before the server has said anything
      server.has(show(step: 2, episodes: [1]))
      await shows.look()
      #expect(shows.all?.first?.progress?.step == 2)
      server.has(show(episodes: [1, 2])) // It's there, and the server still sends the email
      await shows.look()
      #expect(shows.all?.first?.progress == nil)
    }
    await shows.makeOne(of: "s")
    #expect(server.sent == ["POST /api/digests/s/generate"])
    #expect(shows.all?.first?.episodeCount == 2 && shows.failed == nil)
  }

  // They locked the phone, for example
  @Test func withoutAnAnswerTheTableSaysIfTheEpisodeWorked() async {
    let server = Pretend()
    server.has(show(next: .now + 9000, episodes: [1]))
    let shows = await table(server)

    server.whenSent = {
      server.has(show(next: .now + 9000, step: 3, episodes: [1]))
      throw lost
    }
    await shows.makeOne(of: "s")
    #expect(shows.failed == nil && shows.all?.first?.progress?.step == 3) // Still busy

    server.has(show(next: .now + 9000, episodes: [1]))
    await shows.look()
    #expect(shows.failed?.show == "s" && shows.failed?.reason.hasPrefix("We couldn't make the last episode") == true)

    server.whenSent = {
      server.has(show(next: .now + 9000, episodes: [1, 2]))
      throw lost
    }
    await shows.makeOne(of: "s")
    #expect(shows.failed == nil && shows.all?.first?.episodeCount == 2) // Ready already
  }

  @Test func whenItNeverReachedTheServerItSaysSo() async {
    let server = Pretend()
    server.has(show())
    let shows = await table(server)
    server.whenSent = {
      server.answers = [:]
      throw lost
    }
    await shows.makeOne(of: "s")
    #expect(shows.failed == Shows.Failure(show: "s", reason: "Can't connect"))
    #expect(shows.all?.first?.progress == nil) // So they can press it again

    shows.forgetFailed()
    #expect(shows.failed == nil)
  }

  // A no is a no, also while another one of theirs is being made. And a 500 comes after a try that didn't work.
  @Test(arguments: [(409, 1), (500, nil)])
  func whenAnEpisodeDoesNotWorkItSaysWhy(status: Int, step: Int?) async {
    let server = Pretend()
    server.has(show())
    let shows = await table(server)
    server.whenSent = {
      server.has(show(step: step))
      throw Server.Problem(status: status, errorDescription: "Why")
    }
    await shows.makeOne(of: "s")
    #expect(shows.failed == Shows.Failure(show: "s", reason: "Why"))

    try? await shows.throwAway("s")
    server.whenSent = {}
    try? await shows.throwAway("s")
    #expect(shows.failed == nil) // Nothing to read about it anymore
  }
}
