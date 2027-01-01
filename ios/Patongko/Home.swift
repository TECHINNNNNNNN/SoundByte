import SwiftUI

// The table if you're logged in, the account book if you're not
struct Home: View {
  let account: Account

  @State private var isBookAway: Bool

  init(account: Account) {
    self.account = account
    _isBookAway = State(initialValue: account.isLoggedIn)
  }

  var body: some View {
    ZStack {
      if account.isLoggedIn {
        Table(account: account)
          .transition(.asymmetric(insertion: .identity, removal: .opacity))
          // The book only fades away once the whole table is there, or building the table would swallow the fade
          .onAppear { withAnimation(.easeOut(duration: 0.4).delay(0.05)) { isBookAway = true } }
      }
      if !isBookAway {
        Book(account: account)
          .transition(.opacity)
          .zIndex(1)
      }
    }
    .animation(.easeOut(duration: 0.4), value: account.isLoggedIn)
    .onChange(of: account.isLoggedIn) {
      if !account.isLoggedIn { withAnimation(.easeOut(duration: 0.4)) { isBookAway = false } }
    }
  }
}
