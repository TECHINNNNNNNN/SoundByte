import Foundation
import OSLog

// Keeps the tokens in the Keychain, Apple's encrypted storage for passwords
struct Keychain {
  var name = "login"

  private var place: [CFString: Any] { [kSecClass: kSecClassGenericPassword, kSecAttrAccount: name] }

  func read() -> Tokens? {
    var found: CFTypeRef?
    let status = SecItemCopyMatching(place.merging([kSecReturnData: true]) { $1 } as CFDictionary, &found)
    guard status == errSecSuccess, let data = found as? Data else { return nil }
    return try? JSONDecoder().decode(Tokens.self, from: data)
  }

  func save(_ tokens: Tokens) {
    guard let data = try? JSONEncoder().encode(tokens) else { return }
    let new: [CFString: Any] = [
      kSecValueData: data,
      // Readable with the phone locked, for the morning delivery. Never copied to another phone.
      kSecAttrAccessible: kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly,
    ]
    var status = SecItemUpdate(place as CFDictionary, new as CFDictionary)
    if status == errSecItemNotFound {
      status = SecItemAdd(place.merging(new) { $1 } as CFDictionary, nil)
    }
    if status != errSecSuccess { Logger().error("The Keychain didn't keep the login: \(status)") }
  }

  func clear() {
    SecItemDelete(place as CFDictionary)
  }
}
