import SwiftUI

// The app starts here
@main
struct PatongkoApp: App {
  @State private var account = Account()

  var body: some Scene {
    WindowGroup {
      ZStack {
        if account.isLoggedIn {
          Player(newestEpisode: { try Episode.newest(in: await account.ask("/api/digests")) }, logOut: account.logOut)
        } else {
          LogIn(logIn: account.logIn)
        }
      }
      .animation(.easeOut(duration: 0.4), value: account.isLoggedIn)
    }
  }
}
