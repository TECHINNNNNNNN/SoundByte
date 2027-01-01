import Foundation

// Google's or GitHub's page ends at an address of our app. In it is a code for our server, or the reason why not.
enum LoginCode {
  static func read(from address: URL) throws -> String {
    let items = URLComponents(url: address, resolvingAgainstBaseURL: false)?.queryItems ?? []
    if let code = items.first(where: { $0.name == "code" })?.value { return code }
    throw Server.Problem(errorDescription: words(for: items.first { $0.name == "error" }?.value))
  }

  // Short, because there's little room next to the seal
  private static func words(for reason: String?) -> String {
    switch reason {
    case "canceled": "Login canceled. You can try again any time."
    case "no-email": "That email isn't confirmed. Try another way."
    default: "We couldn't log you in. Please try again."
    }
  }
}
