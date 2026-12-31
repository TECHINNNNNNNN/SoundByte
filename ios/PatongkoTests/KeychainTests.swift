import Foundation
import Security
import Testing
@testable import Patongko

struct KeychainTests {
  // Its own name, so a test never touches the real login
  private let keychain = Keychain(name: "test-\(UUID())")

  @Test func keepsTheNewestTokensUntilCleared() {
    #expect(keychain.read() == nil)

    keychain.save(Tokens(accessToken: "a1", refreshToken: "r1"))
    keychain.save(Tokens(accessToken: "a2", refreshToken: "r2"))
    #expect(keychain.read() == Tokens(accessToken: "a2", refreshToken: "r2"))

    keychain.clear()
    #expect(keychain.read() == nil)
  }

  @Test func readableWhileLockedAndOnlyOnThisPhone() throws {
    keychain.save(Tokens(accessToken: "a", refreshToken: "r"))
    defer { keychain.clear() }

    var found: CFTypeRef?
    let query: [CFString: Any] = [
      kSecClass: kSecClassGenericPassword, kSecAttrAccount: keychain.name, kSecReturnAttributes: true,
    ]
    #expect(SecItemCopyMatching(query as CFDictionary, &found) == errSecSuccess)
    let item = try #require(found as? [CFString: Any])
    #expect(item[kSecAttrAccessible] as? String == kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly as String)
  }
}
