import Foundation
import Testing
@testable import Patongko

struct PlanTests {
  @Test func tellsWhatIsUsedAndWhatIsKept() throws {
    func month(_ used: Int, _ kept: Int = 0) throws -> [Int] {
      let plan = try Plan.test(used: used, kept: kept)
      return [plan.used, plan.kept]
    }
    #expect(try month(0) == [0, 0])
    #expect(try month(24000, 8000) == [48, 16])
    #expect(try month(10) == [1, 0]) // Something small doesn't look like nothing
    #expect(try month(45000, 8000) == [90, 10]) // Never over 100 together
    #expect(try month(61000, 8000) == [100, 0])
  }

  @Test func saysWhatThePlanAllows() throws {
    #expect(try Plan.test().allows == "Free: one episode a week, up to 5 minutes")
    #expect(try Plan.test(hasPro: true).allows == "Pro: a new episode every day, up to 10 minutes")
    #expect(try Plan.test(used: 50000).soFar == "Nothing left this month")
  }

  @Test func aFailedCardTurnsProOffButAdminsKeepIt() throws {
    let plan = try Plan.test(paymentFailed: true)
    #expect(plan.allows.hasPrefix("For now: ") && plan.isPaying)
    #expect(plan.problem == "Your card didn't go through, so Pro is off. We've sent you an email about it.")
    #expect(try Plan.test(hasPro: true, paymentFailed: true).problem?.contains("Pro is off") == false)
    #expect(try Plan.test().problem == nil)
  }

  // Apple's rule: the app may say which plan someone has, not how to buy one
  @Test(arguments: [false, true], [false, true]) func neverSaysHowToGetMore(hasPro: Bool, paymentFailed: Bool) throws {
    let plan = try Plan.test(hasPro: hasPro, paymentFailed: paymentFailed)
    let words = [plan.allows, plan.soFar, plan.problem ?? ""].joined(separator: " ")
    #expect(!words.contains(/get pro|upgrade|update|\$|website/.ignoresCase()))
  }
}

extension Plan {
  static func answers(
    hasPro: Bool = false, paymentFailed: Bool = false, used: Int = 0, kept: Int = 0, ends: Date = .now + 864_000
  ) -> (status: Data, usage: Data) {
    let end = ends.formatted(Date.ISO8601FormatStyle(includingFractionalSeconds: true))
    return (
      Data(#"{ "hasPro": \#(hasPro), "hasSubscription": false, "paymentFailed": \#(paymentFailed), "tokenLimit": 1 }"#.utf8),
      Data(#"{ "periodEnd": "\#(end)", "tokensUsed": \#(used), "tokensAllocated": \#(kept), "tokenLimit": 50000 }"#.utf8)
    )
  }

  static func test(hasPro: Bool = false, paymentFailed: Bool = false, used: Int = 0, kept: Int = 0) throws -> Plan {
    let answers = answers(hasPro: hasPro, paymentFailed: paymentFailed, used: used, kept: kept)
    return try Plan(status: answers.status, usage: answers.usage)
  }
}
