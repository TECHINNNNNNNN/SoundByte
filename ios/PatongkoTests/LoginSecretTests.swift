import Foundation
import Testing
@testable import Patongko

struct LoginSecretTests {
  // RFC 7636, appendix B. Our server is tested with the same example.
  @Test func makesTheSameChallengeAsTheStandard() {
    let secret = LoginSecret(words: "dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk")
    #expect(secret.challenge == "E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM")
  }

  @Test func everySecretIsNewAndFitsInAnAddress() {
    let secrets = (0..<200).map { _ in LoginSecret() }
    #expect(Set(secrets.map(\.words)).count == 200)
    for secret in secrets {
      #expect(secret.words.wholeMatch(of: /[\w-]{43}/.asciiOnlyWordCharacters()) != nil)
      #expect(secret.challenge.wholeMatch(of: /[\w-]{43}/.asciiOnlyWordCharacters()) != nil)
    }
  }
}
