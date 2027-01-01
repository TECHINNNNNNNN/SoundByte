import Foundation
import Testing
@testable import Patongko

struct ProfileTests {
  // A server that says what we want
  private final class Pretend {
    var answers: [String: Data] = [:]
    var sent: [String] = []

    func ask(_ path: String) throws -> Data {
      guard let answer = answers[path] else { throw URLError(.notConnectedToInternet) }
      return answer
    }

    func send(_ method: Server.Method, _ path: String, _ body: (any Encodable)?, _ timeout: TimeInterval) throws -> Data {
      let name = (body as? [String: String])?["name"] ?? ""
      sent.append("\(method.rawValue) \(path) \(name)")
      if name == "No" { throw Server.Problem(status: 400, errorDescription: "Your name needs 1 to 50 characters.") }
      knows(name)
      return answers[Profile.me]!
    }

    func knows(_ name: String?, emailVerified: Bool = true) {
      let name = name.map { "\"\($0)\"" } ?? "null"
      answers[Profile.me] = Data(
        #"{ "user": { "id": "u", "name": \#(name), "email": "ann@test.example", "emailVerified": \#(emailVerified) } }"#.utf8
      )
    }

    func has(_ plan: (status: Data, usage: Data)) {
      answers["/api/payments/subscription-status"] = plan.status
      answers["/api/payments/usage"] = plan.usage
    }
  }

  @Test func looksAtThePersonAndTheirPlan() async {
    let server = Pretend()
    server.knows(nil, emailVerified: false)
    server.has(Plan.answers(used: 24000))
    let profile = Profile(ask: server.ask)
    #expect(profile.emailConfirmed) // Until we know better

    await profile.look()
    #expect(profile.user == Profile.User(name: nil, email: "ann@test.example", emailVerified: false))
    #expect(!profile.emailConfirmed && profile.plan?.used == 48 && !profile.cantLoadPlan)
  }

  @Test func withoutInternetItSaysSoAndKeepsWhatItHad() async {
    let server = Pretend()
    server.knows("Ann")
    server.has(Plan.answers(used: 24000))
    let profile = Profile(ask: server.ask)
    await profile.look()

    server.answers = [:]
    await profile.look()
    #expect(profile.cantLoadPlan && profile.user?.name == "Ann" && profile.plan?.used == 48)
  }

  @Test func startsWithTheLastAnswerButNotWithLastMonth() {
    func open(monthEnds: Date) -> Profile {
      let server = Pretend()
      server.knows("Ann", emailVerified: false)
      server.has(Plan.answers(ends: monthEnds))
      return Profile(ask: { _ in throw URLError(.notConnectedToInternet) }) { path in
        server.answers[path].map { SavedAnswer(data: $0, time: .now) }
      }
    }
    let profile = open(monthEnds: .now + 3600)
    #expect(profile.user?.name == "Ann" && !profile.emailConfirmed && profile.plan != nil)
    #expect(open(monthEnds: .now - 3600).plan == nil)
  }

  @Test func changesTheNameOnlyWhenTheServerSaysYes() async throws {
    let server = Pretend()
    server.knows("Ann")
    let profile = Profile(ask: server.ask, send: server.send)
    await profile.look()

    await #expect(throws: Server.Problem.self) { try await profile.changeName(to: "No") }
    #expect(profile.user?.name == "Ann")

    try await profile.changeName(to: "Boom")
    #expect(profile.user?.name == "Boom" && server.sent.last == "PATCH /api/auth/me Boom")
  }
}
