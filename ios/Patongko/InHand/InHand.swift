import SwiftUI

// What you have in your hand, with everything behind it out of the light
struct InHand: View {
  @Binding var held: Held?
  let shows: Shows
  let sound: Sound

  @State private var newShow = Order.new() // Also kept when they put the paper away, until it's ordered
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
    // An order that seemed to fail can still be on the table. What they write next is another show then.
    .onChange(of: held?.paper) {
      if shows.isOnTable(newShow) { newShow = .new() }
    }
  }

  @ViewBuilder private func papers(_ held: Held) -> some View {
    let show = shows.all?.first { held.paper == .show($0.id) }
    let hasMore = held.more != nil

    PaperInHand(spot: held.spot, isOnTop: !hasMore, putBack: putBack) {
      if held.paper == .order {
        OrderPaper(order: $newShow, send: order)
      } else if let show {
        ShowPaper(
          show: show, shows: shows, sound: sound,
          openEpisodes: { self.held?.more = .episodes(shows.episodes(of: show.id)) },
          change: { self.held?.more = .change },
          throwAway: { try await throwAway(show.id) }
        )
      } else {
        Title("This show isn't here anymore")
      }
    }
    // A show's first episode brings more to press, so its paper gets longer
    .animation(.easeOut(duration: 0.4), value: show?.deliveries.isEmpty)
    // It stays until the other one covers it, so the table doesn't shine through
    .opacity(hasMore ? 0 : 1)
    .animation(hasMore ? .easeOut(duration: 0.12).delay(0.3) : .easeOut(duration: 0.1), value: hasMore)
    .transition(.putBack)
    .zIndex(1) // Without it, a paper falls behind the dark when it goes

    if let show, let more = held.more {
      PaperInHand(spot: nil, putBack: putBack) {
        switch more {
        case .episodes(let episodes):
          EpisodesPaper(
            show: show, episodes: episodes, sound: sound,
            throwAway: { try await throwAway($0, from: episodes) }, back: turnBack
          )
        case .change:
          ChangePaper(show: show, save: { try await change(show.id, to: $0) }, back: turnBack)
        }
      }
      .transition(.putBack)
      .zIndex(2)
    }
  }

  // Saving takes a moment. Someone who put the paper away meanwhile stays where they are now.
  private func order() async throws {
    try await shows.order(newShow)
    newShow = .new()
    if held?.paper == .order { putBack() }
  }

  private func change(_ show: Show.ID, to order: Order) async throws {
    try await shows.change(show, to: order)
    if held?.paper == .show(show), case .change = held?.more { turnBack() }
  }

  private func throwAway(_ show: Show.ID) async throws {
    try await shows.throwAway(show)
    sound.forget { $0.show == show }
    if held?.paper == .show(show) { putBack() }
    await shows.look() // There may be enough left for the other shows now
  }

  private func throwAway(_ episode: Episode.ID, from episodes: Episodes) async throws {
    try await episodes.throwAway(episode)
    sound.forget { $0.id == episode }
    await shows.look()
  }

  private func turnBack() {
    withAnimation(.easeOut(duration: 0.2)) { held?.more = nil }
  }

  private func putBack() {
    withAnimation(.easeOut(duration: 0.2)) { held = nil }
  }

  // While they're typing, it only closes the keyboard
  private func pressBeside() {
    if !keyboardIsOpen { return putBack() }
    UIApplication.shared.sendAction(#selector(UIResponder.resignFirstResponder), to: nil, from: nil, for: nil)
  }
}

extension AnyTransition {
  // Quiet: it fades, and its bill is on the table again. How a paper comes is up to PaperInHand.
  fileprivate static let putBack = asymmetric(
    insertion: .identity, removal: .opacity.combined(with: .scale(scale: 0.98))
  )
}
