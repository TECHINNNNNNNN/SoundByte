import SwiftUI

// What you have in your hand, with everything behind it out of the light
struct InHand: View {
  @Binding var held: Held?
  let shows: Shows
  let talks: Talks
  let sound: Sound

  @State private var newShow = Order.new() // Also kept when they put the paper away, until it's ordered
  @State private var drafted: Order? // The last one they ordered from a chat, until we know that it worked
  @State private var keyboardIsOpen = false

  var body: some View {
    GeometryReader { screen in
      ZStack {
        Color(hex: 0x1A0F09)
          .opacity(held == nil ? 0 : 0.5)
          .animation(.easeOut(duration: held == nil ? 0.25 : 0.5), value: held == nil)
          .ignoresSafeArea()
          .onTapGesture(perform: pressBeside)
          .allowsHitTesting(held != nil)
          .accessibilityHidden(true)

        if let held { papers(held) }
      }
      .onKeyboardMove { top in keyboardIsOpen = top < screen.frame(in: .global).maxY }
    }
    // The keyboard comes over the paper. Making room for it would change the paper's size.
    .ignoresSafeArea(.keyboard)
    .startsAtTheEnd()
    // An order that seemed to fail can still be on the table. What they write next is another show then.
    .onChange(of: held?.paper) {
      if shows.isOnTable(newShow) { newShow = .new() }
    }
  }

  @ViewBuilder private func papers(_ held: Held) -> some View {
    let hasMore = held.more != nil

    PaperInHand(spot: held.spot, isOnTop: !hasMore, putBack: $held.putBack) {
      PickedUp(held: $held, paper: held.paper, shows: shows, talks: talks, sound: sound, newShow: $newShow)
    }
    // A show's first episode brings more to press, so its paper gets longer
    .animation(.easeOut(duration: 0.4), value: hasEpisodes(held.paper))
    // It stays until the other one covers it, so the table doesn't shine through
    .opacity(hasMore ? 0 : 1)
    .animation(hasMore ? .easeOut(duration: 0.12).delay(0.3) : .easeOut(duration: 0.1), value: hasMore)
    .transition(.putBack)
    .zIndex(1) // Without it, a paper falls behind the dark when it goes

    if let more = held.more {
      PaperInHand(spot: nil, putBack: $held.putBack) {
        OnTop(
          held: $held, paper: held.paper, more: more, shows: shows, talks: talks, sound: sound, drafted: $drafted
        )
      }
      .transition(.putBack)
      .zIndex(2)
    }
  }

  private func hasEpisodes(_ paper: Held.Paper) -> Bool {
    shows.all?.first { paper == .show($0.id) }?.deliveries.isEmpty == false
  }

  // While they're typing, it only closes the keyboard
  private func pressBeside() {
    if keyboardIsOpen { closeKeyboard() } else { $held.putBack() }
  }
}

func closeKeyboard() {
  UIApplication.shared.sendAction(#selector(UIResponder.resignFirstResponder), to: nil, from: nil, for: nil)
}

extension AnyTransition {
  // Quiet: it fades, and its bill is on the table again. How a paper comes is up to PaperInHand.
  fileprivate static let putBack = asymmetric(
    insertion: .identity, removal: .opacity.combined(with: .scale(scale: 0.98))
  )
}
