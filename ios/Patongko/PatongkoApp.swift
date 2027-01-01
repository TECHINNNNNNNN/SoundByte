import SwiftUI

// The app starts here
@main
struct PatongkoApp: App {
  @State private var account = Account()
  // The unit tests run inside this app. They get an empty screen, so they can't use up the real login.
  private let isUnitTest = NSClassFromString("XCTestCase") != nil

  var body: some Scene {
    WindowGroup {
      ZStack {
        if isUnitTest {
          EmptyView()
        } else if account.isLoggedIn {
          Table(account: account)
        } else {
          LogIn(logIn: account.logIn)
        }
      }
      .animation(.easeOut(duration: 0.4), value: account.isLoggedIn)
    }
  }
}
