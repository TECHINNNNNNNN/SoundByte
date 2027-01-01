import Foundation
import Testing
@testable import Patongko

struct NoteTests {
  private func pick(
    cantLoad: Bool = false, cantPlay: Bool = false, episodeFailed: Bool = false, emailConfirmed: Bool = true,
    _ shows: Show...
  ) -> Note? {
    Note.pick(
      cantLoad: cantLoad, cantPlay: cantPlay, episodeFailed: episodeFailed, emailConfirmed: emailConfirmed, shows: shows
    )
  }

  @Test func thereIsNoSlipWhenNothingIsWrong() {
    #expect(pick() == nil)
    #expect(pick(.test(next: .now)) == nil)
  }

  @Test func theWorstThingComesFirst() {
    #expect(pick(cantLoad: true, cantPlay: true, emailConfirmed: false) == .cantLoad)
    #expect(pick(cantPlay: true, episodeFailed: true) == .cantPlay)
    #expect(pick(episodeFailed: true, emailConfirmed: false) == .episodeFailed)
    #expect(pick(emailConfirmed: false, .test(outOfTokensUntil: .now)) == .confirmEmail)
  }

  @Test func tellsAnEmptyMonthFromOneThatIsNearlyEmpty() {
    let waiting = Show.test("Waiting", outOfTokensUntil: .now)
    #expect(pick(waiting, .test("Paused", isActive: false)) == .nothingLeft)
    #expect(pick(waiting, .test("Goes on")) == .notEnough)
  }

  // The slip holds one line of this, and then what you can do about it
  @Test(arguments: [Note.cantLoad, .cantPlay, .episodeFailed, .confirmEmail, .nothingLeft, .notEnough])
  func theWordsFitOnTheSlip(note: Note) {
    let place = Place.slip
    #expect(HandFont(size: place.writing).width(of: note.rawValue) <= place.size.width)
  }
}
