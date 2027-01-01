import Foundation
import Testing
@testable import Patongko

struct EpisodesTests {
  private func answer(_ episodes: [String]) -> Data {
    let list = episodes.map {
      #"{ "id": "\#($0)", "audioUrl": "https://test.example/\#($0).mp3", "createdAt": "2026-12-31T01:30:00.000Z" }"#
    }
    return Data("""
      { "id": "s", "title": "Show", "searchQuery": "", "frequency": "daily", "audioLength": 2, "mood": "news",
        "language": "thai", "hosts": "classic", "preferredHour": 9, "preferredMinute": 0,
        "timezone": "Asia/Bangkok", "isActive": true, "deliveries": [\(list.joined(separator: ","))],
        "_count": { "deliveries": \(episodes.count) } }
      """.utf8)
  }

  @Test func startsWithTheLastAnswerAndThenAsks() async {
    var asked: [String] = []
    let episodes = Episodes(of: "s") { path in
      asked.append(path)
      return answer(["b", "a"])
    } lastAnswer: { _ in
      SavedAnswer(data: answer(["a"]), time: .now)
    }
    #expect(episodes.all?.map(\.id) == ["a"] && asked.isEmpty)

    await episodes.look()
    #expect(episodes.all?.map(\.id) == ["b", "a"] && asked == ["/api/digests/s"])
  }

  @Test func saysWhenItCantAndKeepsWhatItHad() async {
    var isOnline = true
    let episodes = Episodes(of: "s") { _ in
      if !isOnline { throw URLError(.notConnectedToInternet) }
      return answer(["a"])
    } lastAnswer: { _ in nil }
    await episodes.look()

    isOnline = false
    await episodes.look()
    #expect(episodes.cantLoad && episodes.all?.count == 1)

    isOnline = true
    await episodes.look()
    #expect(!episodes.cantLoad)
  }

  @Test func oneTheyThrowAwayIsGoneRightAway() async throws {
    var sent: [String] = []
    var problem: Server.Problem?
    let episodes = Episodes(of: "s") { _ in answer(["c", "b", "a"]) } lastAnswer: { _ in nil } send: { method, path, _, _ in
      sent.append("\(method.rawValue) \(path)")
      if let problem { throw problem }
      return Data()
    }
    await episodes.look()
    try await episodes.throwAway("b")
    #expect(episodes.all?.map(\.id) == ["c", "a"] && sent == ["DELETE /api/digests/audio/b"])

    problem = Server.Problem(status: 500, errorDescription: "Please try again")
    await #expect(throws: Server.Problem.self) { try await episodes.throwAway("a") }
    #expect(episodes.all?.map(\.id) == ["c", "a"])

    problem = Server.Problem(status: 404, errorDescription: "Not here") // It did work that first time
    try await episodes.throwAway("a")
    #expect(episodes.all?.map(\.id) == ["c"])
  }
}
