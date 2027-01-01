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
}
