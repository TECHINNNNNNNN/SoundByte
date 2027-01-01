import AuthenticationServices
import SwiftUI

extension WebAuthenticationSession {
  // Shows a page in Apple's login sheet, until it goes to an address of our app. Gives back that address,
  // or nothing if they closed the sheet. It knows the logins from Safari, so Google often needs no password.
  func show(_ page: URL) async throws -> URL? {
    do {
      return try await authenticate(using: page, callback: .customScheme("app.patongko"), additionalHeaderFields: [:])
    } catch let error as ASWebAuthenticationSessionError where error.code == .canceledLogin {
      return nil
    }
  }
}
