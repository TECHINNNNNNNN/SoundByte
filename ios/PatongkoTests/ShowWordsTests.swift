import Foundation
import Testing
@testable import Patongko

struct ShowWordsTests {
  @Test func saysTheStyleAndLeavesOutWhatItDoesNotKnow() {
    #expect(Show.test(mood: "friends").style == "Friends, Thai, 2 min")
    #expect(Show.test(mood: "jazz", language: "english").style == "English, 2 min")
    #expect(Show.test(mood: "spicy", hosts: "street").voices == "Spicy, Thai, street voices")
    #expect(Show.test(frequency: "weekly").rhythm == "Every week, 2 minutes")
    #expect(Show.test(frequency: "hourly").rhythm == "2 minutes")
  }

  @Test func saysHowFarAnEpisodeIs() {
    func words(_ step: Int, _ secondsLeft: Int?) -> String { Show.Progress(step: step, secondsLeft: secondsLeft).words }
    #expect(words(0, nil) == "About to start")
    #expect(words(2, 41) == "Writing the script, 45 seconds left")
    #expect(words(3, 2) == "Recording the voices, almost there")
    #expect(words(3, 75) == "Recording the voices, about a minute left")
    #expect(words(1, 130) == "Finding the news, 2 minutes left")
    #expect(words(9, nil) == "Being made now")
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
