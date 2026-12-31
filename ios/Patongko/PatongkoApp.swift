import SwiftUI

// The app starts here
@main
struct PatongkoApp: App {
  @State private var isLoggedIn = false

  var body: some Scene {
    WindowGroup {
      ZStack {
        if isLoggedIn {
          Player()
        } else {
          LogIn { isLoggedIn = true }
        }
      }
      .animation(.easeOut(duration: 0.4), value: isLoggedIn)
    }
  }
}
