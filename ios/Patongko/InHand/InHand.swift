import SwiftUI

// The paper someone picked up from the table
struct Held {
  let show: Show.ID
  let spot: CGRect // Where it lay, on the screen
  var episodes: Episodes? // Set while the list of all episodes is open
}

// What you have in your hand, with everything behind it out of the light
struct InHand: View {
  @Binding var held: Held?
  let shows: Shows
  let sound: Sound

  var body: some View {
    ZStack {
      Color(hex: 0x1A0F09)
        .opacity(held == nil ? 0 : 0.5)
        .animation(.easeOut(duration: held == nil ? 0.25 : 0.5), value: held == nil)
        .ignoresSafeArea()
        .onTapGesture(perform: putBack)
        .allowsHitTesting(held != nil)
        .accessibilityHidden(true)

      if let held {
        let show = shows.all?.first { $0.id == held.show }
        let hasList = held.episodes != nil

        PaperInHand(spot: held.spot, isOnTop: !hasList, putBack: putBack) {
          if let show {
            ShowPaper(
              show: show, mayBeOld: shows.mayBeOld, emailConfirmed: shows.emailConfirmed, sound: sound,
              openEpisodes: openEpisodes
            )
          } else {
            Title("This show isn't here anymore")
          }
        }
        // It stays until the list covers it, so the table doesn't shine through
        .opacity(hasList ? 0 : 1)
        .animation(hasList ? .easeOut(duration: 0.12).delay(0.3) : .easeOut(duration: 0.1), value: hasList)
        .transition(.putBack)
        .zIndex(1) // Without it, a paper falls behind the dark when it goes

        if let show, let episodes = held.episodes {
          PaperInHand(spot: nil, putBack: putBack) {
            EpisodesPaper(show: show, episodes: episodes, sound: sound, back: closeEpisodes)
          }
          .transition(.putBack)
          .zIndex(2)
        }
      }
    }
  }

  private func openEpisodes() {
    if let show = held?.show { held?.episodes = shows.episodes(of: show) }
  }

  private func closeEpisodes() {
    withAnimation(.easeOut(duration: 0.2)) { held?.episodes = nil }
  }

  private func putBack() {
    withAnimation(.easeOut(duration: 0.2)) { held = nil }
  }
}

extension AnyTransition {
  // Quiet: it fades, and its bill is on the table again. How a paper comes is up to PaperInHand.
  fileprivate static let putBack = asymmetric(
    insertion: .identity, removal: .opacity.combined(with: .scale(scale: 0.98))
  )
}
