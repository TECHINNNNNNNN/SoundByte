import CryptoKit
import Foundation

// A random secret for one login with Google or GitHub. Only its hash, the challenge, goes along in the address.
// Our server gives the login to whoever shows the secret itself at the end. The standard for this is PKCE (RFC 7636).
struct LoginSecret {
  let words: String

  var challenge: String {
    Self.fitsInAnAddress(Data(SHA256.hash(data: Data(words.utf8))))
  }

  init(words: String) { self.words = words }

  init() {
    var random = SystemRandomNumberGenerator() // Impossible to guess
    words = Self.fitsInAnAddress(Data((0..<32).map { _ in UInt8.random(in: .min ... .max, using: &random) }))
  }

  // The kind of base64 without + / and =
  private static func fitsInAnAddress(_ data: Data) -> String {
    data.base64EncodedString()
      .replacing("+", with: "-")
      .replacing("/", with: "_")
      .replacing("=", with: "")
  }
}
