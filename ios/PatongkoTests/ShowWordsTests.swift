import Foundation
import Testing
@testable import Patongko

struct ShowWordsTests {
  @Test func saysTheStyleAndLeavesOutWhatItDoesNotKnow() {
    #expect(Show.test(mood: "friends").style == "Friends, Thai, 2 min")
    #expect(Show.test(mood: "jazz", language: "english").style == "English, 2 min")
  }

  @Test func saysWhenTheNextEpisodeComes() {
    let now = Date.now
    let tomorrow = now.addingTimeInterval(24 * 60 * 60)
    let later = now.addingTimeInterval(5 * 24 * 60 * 60)

    #expect(Show.test(next: tomorrow).next(emailConfirmed: true, now: now).hasPrefix("Next: tomorrow, "))
    // Another try or an empty month moves it
    #expect(Show.test(next: later, nextTry: tomorrow).next(emailConfirmed: true, now: now).hasPrefix("Next: tomorrow, "))
    #expect(Show.test(next: later, outOfTokensUntil: tomorrow).next(emailConfirmed: true, now: now).hasPrefix("Next: tomorrow, "))
    #expect(Show.test().next(emailConfirmed: true) == "No day set yet")
  }

  @Test func saysWhyThereIsNoDate() {
    #expect(Show.test(isActive: false, next: .now, step: 1).next(emailConfirmed: false) == "Being made now")
    #expect(Show.test(next: .now, step: 0).next(emailConfirmed: true) == "About to be made")
    #expect(Show.test(isActive: false, next: .now).next(emailConfirmed: false) == "Paused")
    #expect(Show.test(next: .now).next(emailConfirmed: false) == "Next: after your email")
  }
}
