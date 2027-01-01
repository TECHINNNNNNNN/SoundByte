import Foundation
import Testing
@testable import Patongko

struct OrderTests {
  private func sent(_ order: Order) throws -> [String: Any] {
    try #require(JSONSerialization.jsonObject(with: JSONEncoder().encode(order.ready)) as? [String: Any])
  }

  @Test(arguments: [
    ("th-TH", "Europe/Paris", "thai"), ("en-US", "Asia/Bangkok", "thai"), ("en-US", "Europe/Paris", "english"),
  ])
  func startsInThaiForThaiSpeakersAndInThailand(phone: String, zone: String, language: String) {
    #expect(Order.new(language: phone, timeZone: TimeZone(identifier: zone)!).language == language)
  }

  @Test func aNewOneSendsItsClockAndStartsRightAway() throws {
    let sent = try sent(.new(language: "en", timeZone: TimeZone(identifier: "Europe/Paris")!))
    #expect(sent["timezone"] as? String == "Europe/Paris")
    #expect(sent["rightAway"] as? Bool == true)
    #expect(sent["preferredHour"] as? Int == 9 && sent["preferredMinute"] as? Int == 0)
  }

  @Test func aChangeKeepsWhatTheShowHas() throws {
    let order = Order(for: .test("News", mood: "spicy", hosts: "street", next: .now))
    #expect(order.title == "News" && order.mood == "spicy" && order.hosts == "street" && order.audioLength == 2)

    let sent = try sent(order)
    #expect(sent["preferredHour"] as? Int == 7 && sent["preferredMinute"] as? Int == 30)
    #expect(sent["id"] == nil && sent["timezone"] == nil && sent["rightAway"] == nil)
  }

  @Test func onePaperIsOneShowHoweverOftenTheyPress() throws {
    var order = Order.new()
    let first = try sent(order)["id"] as? String
    order.title = "Another name"
    #expect(try sent(order)["id"] as? String == first)
    #expect(first?.wholeMatch(of: /[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}/) != nil) // The server takes no other kind
    #expect(Order.new().id != first)
  }

  @Test func aShowWithoutADateHasNoTimeToChange() throws {
    let sent = try sent(Order(for: .test(next: nil)))
    #expect(sent["preferredHour"] == nil && sent["preferredMinute"] == nil)
  }

  @Test func tidiesUpBeforeItIsSent() {
    let order = Order(title: " News ", searchQuery: "  ", language: "english", hosts: "street").ready
    #expect(order.title == "News" && order.searchQuery.isEmpty)
    #expect(order.hosts == "classic") // The street hosts only speak Thai
  }
}
