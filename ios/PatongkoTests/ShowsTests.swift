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
