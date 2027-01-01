import Foundation
import Testing
@testable import Patongko

struct ShowsTests {
  // A server that says what we want
  private final class Pretend {
    var answers = ["/api/digests": "[]", "/api/auth/me": #"{ "user": { "emailVerified": true } }"#]

    func ask(_ path: String) throws -> Data {
      guard let answer = answers[path] else { throw URLError(.notConnectedToInternet) }
      return Data(answer.utf8)
    }
  }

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
    let shows = Shows(ask: server.ask)
    await shows.look()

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
    let next = (now + nextIn).formatted(Date.ISO8601FormatStyle(includingFractionalSeconds: true))
    let old = """
      [{ "id": "s", "title": "Old", "searchQuery": "", "frequency": "daily", "audioLength": 2, "mood": "news",
         "language": "thai", "hosts": "classic", "preferredHour": 9, "preferredMinute": 0,
         "timezone": "Asia/Bangkok", "isActive": true, "nextGenerationAt": "\(next)", "deliveries": [],
         "_count": { "deliveries": 0 } }]
      """
    let saved = ["/api/digests": old, "/api/auth/me": #"{ "user": { "emailVerified": false } }"#]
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

  @Test func sendsAnOrderOrAChangeAndThenLooksAgain() async throws {
    let server = Pretend()
    var sent: [String] = []
    let shows = Shows(ask: server.ask, send: { method, path, body in
      sent.append("\(method.rawValue) \(path) \((body as? Order)?.title ?? "")")
    })
    try await shows.order(Order(title: " Football "))
    #expect(shows.all != nil) // It looked, so the new show is on the table

    try await shows.change("s", to: Order(title: "News"))
    #expect(sent == ["POST /api/digests Football", "PUT /api/digests/s News"])
  }

  @Test func whenSendingFailsItSaysWhy() async {
    let shows = Shows(ask: Pretend().ask, send: { _, _, _ in throw URLError(.notConnectedToInternet) })
    await #expect(throws: URLError.self) { try await shows.order(Order()) }
    await #expect(throws: URLError.self) { try await shows.change("s", to: Order()) }
  }

  // The server saves the order, and then the phone loses its connection, or only gets a 502 from the host
  @Test(arguments: [nil, 502])
  func whenOnlyTheAnswerGetsLostTheOrderStillWorked(status: Int?) async throws {
    let show = """
      [{ "id": "s", "title": "New", "searchQuery": "", "frequency": "daily", "audioLength": 2, "mood": "news",
         "language": "thai", "hosts": "classic", "preferredHour": 9, "preferredMinute": 0,
         "timezone": "Asia/Bangkok", "isActive": true, "nextGenerationAt": null, "deliveries": [],
         "_count": { "deliveries": 0 } }]
      """
    let server = Pretend()
    let shows = Shows(ask: server.ask, send: { _, _, _ in
      server.answers["/api/digests"] = show
      throw Server.Problem(status: status, errorDescription: "Can't connect")
    })

    try await shows.order(Order(id: "s"))
    #expect(shows.isOnTable(Order(id: "s")) && !shows.isOnTable(Order(id: "t")))
    await #expect(throws: Server.Problem.self) { try await shows.order(Order(id: "t")) }
  }

  @Test func whenTheServerSaysNoItIsANo() async {
    let server = Pretend()
    let shows = Shows(ask: server.ask, send: { _, _, _ in throw Server.Problem(status: 403, errorDescription: "No room") })
    await #expect(throws: Server.Problem.self) { try await shows.order(.new()) }
    #expect(shows.all == nil) // Nothing to look for then
  }

  @Test func onlyLooksAgainWhenThereMayBeNews() {
    let now = Date.now
    func isTime(_ show: Show, seen ago: TimeInterval = 600) -> Bool {
      Shows.timeToLook([show], lastLook: now - ago, now: now)
    }

    #expect(isTime(.test(step: 1)))
    #expect(isTime(.test(next: now - 60)))
    #expect(isTime(.test(next: now - 9000, nextTry: now - 60)))

    #expect(!isTime(.test(next: now + 60)))
    #expect(!isTime(.test(next: now - 60), seen: 10)) // It saw that already
    #expect(!isTime(.test(isActive: false, next: now - 60)))
    #expect(!isTime(.test()))
  }
}
