import Foundation
import Testing
@testable import Patongko

struct ConfirmLinkTests {
  @Test func saysWhenItIsSentAndCanBeAskedAgain() async {
    var asked: [String] = []
    let link = ConfirmLink { method, path, _, _ in
      asked.append("\(method.rawValue) \(path)")
      return Data()
    }
    #expect(link.answer == nil)

    await link.send()
    #expect(link.answer == "Sent. Look in your inbox, and in spam")
    #expect(asked == ["POST /api/auth/send-confirm-email"])

    link.forget()
    #expect(link.answer == nil)
  }

  @Test func saysWhyItDidNotWork() async {
    let link = ConfirmLink { _, _, _, _ in throw Server.Problem.noConnection }
    await link.send()
    #expect(link.answer == "Can't connect. Please try again.")
  }
}
