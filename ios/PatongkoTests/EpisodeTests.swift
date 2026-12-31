import Foundation
import Testing
@testable import Patongko

struct EpisodeTests {
  private func newest(_ answer: String) throws -> Episode? {
    try Episode.newest(in: Data(answer.utf8))
  }

  @Test func takesTheNewestOfAllShows() throws {
    let episode = try newest("""
      [
        { "title": "Football", "deliveries": [
          { "audioUrl": "https://test.example/football.mp3", "hook": null, "createdAt": "2026-12-30T23:59:59.999Z" } ] },
        { "title": "ข่าวเช้า", "deliveries": [
          { "audioUrl": "https://test.example/news.mp3", "hook": "Rain again?", "createdAt": "2026-12-31T01:30:00.000Z" } ] },
        { "title": "Nothing yet", "deliveries": [] }
      ]
      """)
    #expect(episode == Episode(title: "ข่าวเช้า", hook: "Rain again?", audio: URL(string: "https://test.example/news.mp3")!))
  }

  @Test func withoutEpisodesThereIsNone() throws {
    #expect(try newest("[]") == nil)
    #expect(try newest(#"[{ "title": "Nothing yet", "deliveries": [] }]"#) == nil)
  }
}
