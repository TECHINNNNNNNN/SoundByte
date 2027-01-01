import Foundation
import Testing
@testable import Patongko

struct ShowTests {
  @Test func readsWhatTheServerSends() throws {
    let shows = try Show.list(from: Data("""
      [{ "id": "t", "userId": "u", "title": "ข่าวเช้า", "searchQuery": "Rain", "frequency": "daily", "audioLength": 2,
         "language": "thai", "mood": "friends", "hosts": "classic", "isActive": true,
         "preferredHour": 9, "preferredMinute": 5, "timezone": "Asia/Bangkok",
         "nextGenerationAt": "2027-01-01T02:00:00.000Z", "nextTryAt": null, "progress": { "step": 2, "secondsLeft": null },
         "deliveries": [{ "id": "t1", "audioUrl": "https://test.example/t1.mp3", "hook": null,
                          "createdAt": "2026-12-31T01:30:00.000Z" }],
         "_count": { "deliveries": 307 } }]
      """.utf8))

    let show = try #require(shows.first)
    #expect(show.title == "ข่าวเช้า")
    #expect(show.preferredHour == 9 && show.preferredMinute == 5)
    #expect(show.nextGenerationAt == Date(timeIntervalSince1970: 1_798_768_800))
    #expect(show.outOfTokensUntil == nil)
    #expect(show.progress?.step == 2)
    #expect(show.episodeCount == 307)
    let file = URL(string: "https://test.example/t1.mp3")!
    let made = Date(timeIntervalSince1970: 1_798_680_600)
    #expect(shows.newest == Track(id: "t1", from: "t", name: "ข่าวเช้า", made: made, file: file))
  }

  @Test func aNewEpisodeIsNewerThanTheLastOne() {
    let (old, new) = (Episode.test("old", at: 100), Episode.test("new", at: 200))
    #expect(Show.test(episodes: [new]).hasNewEpisode(since: .test(episodes: [old])))
    #expect(Show.test(episodes: [old]).hasNewEpisode(since: .test()))
    #expect(!Show.test(episodes: [old]).hasNewEpisode(since: .test(episodes: [new, old]))) // They threw that one away
    #expect(!Show.test().hasNewEpisode(since: .test()))
  }

  @Test func theNewestIsTheNewestOfAllShows() {
    let shows = [
      Show.test("Football", episodes: [.test("f", at: 100)]),
      Show.test("News", episodes: [.test("n", at: 200)]),
      Show.test("Nothing yet"),
    ]
    #expect(shows.newest?.id == "n")
    #expect([Show.test("Nothing yet")].newest == nil)
  }
}

extension Show {
  static func test(
    _ title: String = "Test", frequency: String = "daily", mood: String = "news", language: String = "thai",
    hosts: String = "classic", isActive: Bool = true,
    next: Date? = nil, outOfTokensUntil: Date? = nil, nextTry: Date? = nil, step: Int? = nil, episodes: [Episode] = []
  ) -> Show {
    Show(
      id: title, title: title, searchQuery: "", frequency: frequency, audioLength: 2, mood: mood, language: language,
      hosts: hosts, preferredHour: 7, preferredMinute: 30, timezone: "Asia/Bangkok", isActive: isActive,
      nextGenerationAt: next, outOfTokensUntil: outOfTokensUntil, nextTryAt: nextTry,
      progress: step.map { Progress(step: $0, secondsLeft: nil) }, deliveries: episodes,
      _count: Count(deliveries: episodes.count)
    )
  }
}

extension Episode {
  static func test(_ id: String, at seconds: TimeInterval) -> Episode {
    Episode(id: id, audioUrl: URL(string: "https://test.example/\(id).mp3")!, createdAt: Date(timeIntervalSince1970: seconds))
  }
}
