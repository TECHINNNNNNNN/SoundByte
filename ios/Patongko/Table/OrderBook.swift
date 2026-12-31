import SwiftUI

// The order book. Its page is for a new show, and its cover has your account.
struct OrderBook: View {
  let count: Int? // How many shows there are, or nil while we don't know yet
  let logOut: () async -> Void

  var body: some View {
    ZStack(alignment: .topLeading) {
      Sheet(place: .orderBook) { OrderPage(count: count) }
      Sheet(place: .cover) { Cover(logOut: logOut) }
    }
  }
}

struct OrderPage: View {
  @Environment(\.em) private var em
  let count: Int?

  var body: some View {
    VStack(alignment: .leading, spacing: 0) {
      Hand((count ?? 0) > 0 ? "What else do you want to hear about?" : "What do you want to hear about?", .name, size: 1.36, lineHeight: 1.16)
        .padding(.top, em * 0.04)
        .padding(.bottom, em * 0.26)
      Hand("News, friends or spicy", .pencil)
        .padding(.bottom, em * 0.14)
      Hand("2, 5 or 10 minutes", .pencil)
      Hand(count == 0 ? "Order your first show" : "Order a show", .red, size: 1.1)
        .circled(.red)
        .padding(.top, em * 0.32)
        .padding(.leading, em * -0.5)
    }
  }
}

private struct Cover: View {
  let logOut: () async -> Void
  @State private var isAsking = false

  var body: some View {
    Button { isAsking = true } label: {
      Hand("Your account", .darkBlue, lineHeight: 1.5)
        .underlined(.darkBlue)
        .frame(maxWidth: .infinity, maxHeight: .infinity)
    }
    .buttonStyle(Pressed())
    .confirmationDialog("Your account", isPresented: $isAsking) {
      Button("Log out", role: .destructive) { Task { await logOut() } }
    }
  }
}
