import SwiftUI

// One show in your hand: what it is, its newest episode, and what you can do with it
struct ShowPaper: View {
  let show: Show
  let mayBeOld: Bool // Then there's probably a newer episode, so the lines about that stay empty for a moment
  let emailConfirmed: Bool
  let sound: Sound
  let openEpisodes: () -> Void
  let change: () -> Void

  var body: some View {
    ViewThatFits(in: .vertical) {
      lines
      ScrollView { lines }.scrollIndicators(.hidden)
    }
  }

  private var lines: some View {
    VStack(alignment: .leading, spacing: 0) {
      Title(show.title)
      About(show.searchQuery)
      Fact(show.voices)
      Fact(show.rhythm)
      Fact(mayBeOld ? " " : show.progress?.words ?? show.next(emailConfirmed: emailConfirmed))
      Fact(soFar)

      if let newest = show.deliveries.first {
        PlayRow(
          words: "Listen to the newest", day: newest.createdAt.day(), track: show.track(newest), sound: sound
        )
        .padding(.top, 8)
        .opacity(mayBeOld ? 0 : 1)
        .animation(.easeOut(duration: 0.4), value: mayBeOld)
        .disabled(mayBeOld)
      }
      HStack(alignment: .top, spacing: 0) {
        if !show.deliveries.isEmpty {
          Tool(drawing: .list, name: "All episodes", action: openEpisodes)
        }
        Tool(drawing: .pencil, name: "Change", action: change)
      }
      .padding(.top, 10)
    }
    .frame(maxWidth: .infinity, alignment: .leading)
  }

  private var soFar: String {
    switch show.episodeCount {
    case 0: "No episodes yet"
    case 1: "1 episode so far"
    default: "\(show.episodeCount) episodes so far"
    }
  }
}
