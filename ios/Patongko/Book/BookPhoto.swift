import SwiftUI

// The photo of the book, and what lies on it. The keyboard pushes it all up.
struct BookPhoto<Things: View>: View {
  let isNew: Bool
  let isCovered: Bool // By a paper
  @ViewBuilder let things: Things

  @State private var keyboardTop = CGFloat.infinity

  var body: some View {
    GeometryReader { screen in
      let page = BookPage(screen: screen.size, keyboardTop: keyboardTop)

      ZStack {
        Image(.book)
          .resizable()
          .onTapGesture(perform: closeKeyboard)
          .accessibilityHidden(true)
        // The same page with other words on it
        Image(.signUp)
          .resizable()
          .opacity(isNew ? 1 : 0)
          .allowsHitTesting(false)
          .accessibilityHidden(true)
          .onPhoto(x: 180, y: 1686, width: 1110, height: 1376)
        things
      }
      .environment(\.pixel, page.pixel)
      .frame(width: page.size.width, height: page.size.height)
      .offset(y: page.top)
    }
    .background(Color(red: 0.11, green: 0.07, blue: 0.05))
    .ignoresSafeArea()
    .onKeyboardMove { top in
      if !isCovered { move(to: top) } // Otherwise they're typing on the paper
    }
    .onChange(of: isCovered) {
      if isCovered { move(to: .infinity) }
    }
  }

  private func move(to top: CGFloat) {
    withAnimation(.smooth(duration: 0.35)) { keyboardTop = top }
  }
}
