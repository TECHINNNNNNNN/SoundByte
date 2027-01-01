import Foundation
import Testing
@testable import Patongko

struct LoginCodeTests {
  @Test func findsTheCode() throws {
    #expect(try LoginCode.read(from: URL(string: "app.patongko:/login?code=aB-9_z")!) == "aB-9_z")
  }

  @Test(arguments: [
    ("error=canceled", "Login canceled. You can try again any time."),
    ("error=no-email", "That email isn't confirmed. Try another way."),
    ("error=failed", "We couldn't log you in. Please try again."),
    ("", "We couldn't log you in. Please try again."),
  ])
  func orSaysWhyThereIsNone(query: String, words: String) {
    let problem = #expect(throws: Server.Problem.self) {
      try LoginCode.read(from: URL(string: "app.patongko:/login?\(query)")!)
    }
    #expect(problem?.localizedDescription == words)
  }
}
