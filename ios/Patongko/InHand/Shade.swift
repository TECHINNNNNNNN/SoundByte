import SwiftUI

// Takes the light off everything behind the paper in your hand. Pressing it puts the paper away.
struct Shade: View {
  let isDown: Bool
  let putAway: () -> Void

  @State private var keyboardIsOpen = false

  var body: some View {
    GeometryReader { screen in
      Color(hex: 0x1A0F09)
        .opacity(isDown ? 0.5 : 0)
        .animation(.easeOut(duration: isDown ? 0.5 : 0.25), value: isDown)
        .onTapGesture(perform: press)
        .allowsHitTesting(isDown)
        .onKeyboardMove { top in keyboardIsOpen = top < screen.frame(in: .global).maxY }
    }
    .ignoresSafeArea()
    .accessibilityHidden(true)
  }

  // While they're typing, it only closes the keyboard
  private func press() {
    if keyboardIsOpen { closeKeyboard() } else { putAway() }
  }
}

func closeKeyboard() {
  UIApplication.shared.sendAction(#selector(UIResponder.resignFirstResponder), to: nil, from: nil, for: nil)
}
