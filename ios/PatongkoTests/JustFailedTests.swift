import Foundation
import Testing
@testable import Patongko

struct JustFailedTests {
  private let now = Date.now
  private let first = Episode.test("1", at: 100)
  private let second = Episode.test("2", at: 200)

  // It was being made the last time we looked
  private func failed(_ show: Show, before: Show? = nil) -> Bool {
    show.justFailed(since: before ?? .test(step: 2, episodes: [first]), now: now)
  }

  @Test func whenItStoppedWithoutAnythingNew() {
    #expect(failed(.test(next: now + 9000, episodes: [first])))
    #expect(failed(.test(next: now + 9000))) // They threw the old one away meanwhile
    #expect(failed(.test(next: now - 60, nextTry: now + 300, episodes: [first]))) // It comes late
  }

  @Test func notWhenItWorkedOrIsStillBusy() {
    #expect(!failed(.test(next: now + 9000, episodes: [second])))
    #expect(!failed(.test(next: now + 9000, step: 3, episodes: [first])))
    #expect(!failed(.test(next: now + 9000, episodes: [first]), before: .test(episodes: [first])))
  }

  @Test func notWhenTheTableSaysItAlready() {
    #expect(!failed(.test(isActive: false, next: now + 9000, episodes: [first])))
    #expect(!failed(.test(next: now + 9000, outOfTokensUntil: now + 9000, episodes: [first])))
  }

  @Test func notWhenAnotherTryCanStillBringItOnTime() {
    #expect(!failed(.test(next: now + 600, episodes: [first])))
    #expect(failed(.test(next: now + 600, nextTry: now + 900, episodes: [first])))
  }
}
