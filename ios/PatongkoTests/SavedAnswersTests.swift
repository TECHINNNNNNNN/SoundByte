import Foundation
import Testing
@testable import Patongko

struct SavedAnswersTests {
  @Test func keepsTheLastAnswerOfEachQuestion() throws {
    let saved = SavedAnswers(folder: .temporaryDirectory.appending(path: "test-\(UUID())"))
    #expect(saved.read("/api/digests") == nil)

    saved.save(Data("old".utf8), for: "/api/digests")
    saved.save(Data("new".utf8), for: "/api/digests")
    saved.save(Data("ann".utf8), for: "/api/auth/me")
    let shows = try #require(saved.read("/api/digests"))
    #expect(shows.data == Data("new".utf8) && abs(shows.time.timeIntervalSinceNow) < 5)
    #expect(saved.read("/api/auth/me")?.data == Data("ann".utf8))

    saved.clear()
    #expect(saved.read("/api/digests") == nil && saved.read("/api/auth/me") == nil)
  }
}
