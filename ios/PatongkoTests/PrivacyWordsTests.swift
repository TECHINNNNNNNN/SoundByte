import Foundation
import Testing
@testable import Patongko

struct PrivacyWordsTests {
  private let words = PrivacyWords.ours
  private var links: [URL] { words.parts.flatMap(\.lines).flatMap(\.ownParts).compactMap(\.link) }

  @Test func theWebsitesWordsAreInTheApp() {
    #expect(words.parts.map(\.title).contains("In the iPhone app"))
    #expect(words.parts.allSatisfy { !$0.lines.isEmpty })
  }

  @Test func youCanWriteToOurOwnAddress() throws {
    let site = try #require(Bundle.main.object(forInfoDictionaryKey: "SITE") as? String)
    #expect(links.contains(URL(string: "mailto:hello@\(site)")!))
  }

  @Test func everyLinkWorksAndNoMarksAreLeft() {
    let shown = words.parts.flatMap(\.lines).flatMap(\.ownParts).map(\.text).joined()
    #expect(links.count == 3)
    #expect(!["{", "}", "[", "]", "](", "mailto"].contains { shown.contains($0) })
  }
}
