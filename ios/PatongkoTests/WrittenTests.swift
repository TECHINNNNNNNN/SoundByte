import Foundation
import Testing
@testable import Patongko

struct WrittenTests {
  private let draft = Written(
    mood: "spicy", language: "thai", hosts: "street", frequency: "weekly", weekday: "monday", time: "07:00",
    audioLength: 10
  )
  // Monday 07:00 in Bangkok, and still Sunday in New York
  private let monday = ISO8601DateFormatter().date(from: "2027-01-04T00:00:00Z")!

  @Test func saysHowItSoundsAndWhenItComes() {
    #expect(draft.lines == ["Spicy, Thai, street voices", "Every Monday at 07:00, 10 minutes", ""])
  }

  @Test func saysItWhenTheFirstOneComesRightAway() {
    let anyDay = Written(weekday: "", time: "").over(draft)
    #expect(anyDay.lines.dropFirst() == ["Every week, 10 minutes", "The first one right away"])
  }

  @Test func saysItWhenAShowIsPaused() {
    #expect(Written(isActive: false).over(draft).lines[2] == "Paused")
    #expect(Written(isActive: true).over(draft).lines[2] == "")
  }

  @Test func waitsWithTheDayUntilItKnowsTheTime() {
    #expect(Written().lines == ["", "", ""])
    #expect(Written(frequency: "weekly", weekday: "monday").lines[1] == "")
  }

  @Test func aShowOnTheTableHasItsDayWhereItIsMadeFor() {
    let weekly = Written(.test(frequency: "weekly", next: monday))
    #expect(weekly.weekday == "monday" && weekly.time == "07:30")
    #expect(Written(.test(frequency: "daily", next: monday)).weekday == "")
    #expect(Written(.test(next: nil)).time == "") // It waits for their email
  }

  @Test func aChangeLiesNextToTheShowOnTheTable() throws {
    let show = Show.test("News", frequency: "weekly", next: monday)
    let laid = try #require(Laid(.change("News", Written(audioLength: 5, isActive: false)), before: nil, on: [show]))
    #expect(laid.was == Written(show) && laid.show?.id == "News")
    #expect(laid.now == Written(audioLength: 5, isActive: false).over(Written(show)))
    #expect(laid.change == Change(audioLength: 5, isActive: false))

    #expect(Laid(.change("gone", Written()), before: nil, on: [show]) == nil)
  }

  @Test func aNewShowLiesNextToHowItWasBefore() throws {
    let laid = try #require(Laid(.new(Written(title: "B")), before: Written(title: "A"), on: []))
    #expect(laid.now.title == "B" && laid.was?.title == "A" && laid.change == nil)
  }

  @Test func onlySendsWhatIsDifferentInTheWordsOfTheServer() throws {
    let change = Change(from: draft, to: Written(weekday: "friday", time: "08:30", audioLength: 2).over(draft))
    #expect(change == Change(weekday: "friday", preferredHour: 8, preferredMinute: 30, audioLength: 2))
    let sent = try JSONSerialization.jsonObject(with: JSONEncoder().encode(Change(isActive: false))) as? NSDictionary
    #expect(sent == ["isActive": false])
    #expect(Change(from: draft, to: draft).isEmpty)
  }

  @Test func theButtonSaysWhatItDoes() {
    #expect(Change(isActive: false).button == "Pause the show")
    #expect(Change(isActive: true).button == "Start it again")
    #expect(Change(audioLength: 2, isActive: false).button == "Save the changes")
  }

  @Test func ordersItForTheDayAndTimeOnThePaper() {
    let order = Order(for: Written(title: "Serie A", time: "07:30").over(draft), timeZone: TimeZone(identifier: "UTC")!)
    #expect(order.title == "Serie A" && order.weekday == "monday" && order.rightAway == false)
    #expect(order.preferredHour == 7 && order.preferredMinute == 30 && order.audioLength == 10 && order.id != nil)

    let now = Order(for: Written(weekday: "", time: "").over(draft))
    #expect(now.rightAway == true && now.weekday == nil)
  }

  @Test func orderingTheSameAgainIsTheSameOrder() {
    let first = Order(for: draft)
    #expect(Order(for: draft).again(after: first).id == first.id)
    #expect(Order(for: Written(audioLength: 2).over(draft)).again(after: first).id != first.id)
    #expect(first.again(after: nil) == first)
  }
}
