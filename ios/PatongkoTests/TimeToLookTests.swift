import Foundation
import Testing
@testable import Patongko

struct TimeToLookTests {
  private let now = Date.now

  private func isTime(_ show: Show, seen ago: TimeInterval = 600) -> Bool {
    [show].timeToLook(lastLook: now - ago, now: now)
  }

  @Test func looksAgainWhenThereMayBeNews() {
    #expect(isTime(.test(step: 1)))
    #expect(isTime(.test(next: now - 60)))
    #expect(isTime(.test(next: now - 9000, nextTry: now - 60)))
  }

  @Test func leavesTheServerAloneWhenThereIsNone() {
    #expect(!isTime(.test(next: now + 60)))
    #expect(!isTime(.test(next: now - 60), seen: 10)) // It saw that already
    #expect(!isTime(.test(isActive: false, next: now - 60)))
    #expect(!isTime(.test()))
  }
}
