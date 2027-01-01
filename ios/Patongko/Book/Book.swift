import SwiftUI

// The account book of the cat อาม่า, for people who aren't logged in. A forgotten password is on a paper over it.
struct Book: View {
  let account: Account

  @State private var email = "" // What they typed in the book is on the paper too
  @State private var hasForgotten = false

  var body: some View {
    ZStack {
      BookForm(account: account, email: $email, isCovered: hasForgotten) { hasForgotten = true }
      Shade(isDown: hasForgotten, putAway: putBack)
      if hasForgotten {
        PaperInHand(spot: nil, putBack: putBack) {
          ForgotPaper(email: email, send: account.sendPasswordLink)
        }
        .transition(.putBack)
        .zIndex(1)
      }
    }
    // The keyboard comes over the paper. Making room for it would change the paper's size.
    .ignoresSafeArea(.keyboard)
    .startsAtTheEnd()
    .preferredColorScheme(.light)
  }

  private func putBack() {
    withAnimation(.easeOut(duration: 0.2)) { hasForgotten = false }
  }
}
