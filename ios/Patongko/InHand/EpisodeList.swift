import SwiftUI

// The episodes under each other, with the month above each part. It opens at the one that's playing.
// "Throw some away" turns every "Listen" into "Throw away".
struct EpisodeList: View {
  let show: Show
  let days: [EpisodeDay]
  let sound: Sound
  let isThrowing: Bool
  let throwAway: (Episode.ID) async -> Void

  @Environment(\.em) private var em
  @State private var asking: Episode.ID? // The one they want to throw away
  @State private var isBusy = false

  var body: some View {
    ScrollViewReader { list in
      ScrollView {
        LazyVStack(alignment: .leading, spacing: 0) {
          // Not grouped by month: rows stop updating when the group around them changes
          ForEach(days) { day in
            VStack(alignment: .leading, spacing: 0) {
              if let month = day.month {
                Hand(month, .name)
                  .padding(.top, day.id == days.first?.id ? 0 : em * 0.9)
                  .padding(.bottom, em * 0.1)
                  .accessibilityAddTraits(.isHeader)
              }
              row(day)
            }
          }
        }
        .animation(.easeOut(duration: 0.25), value: days.map(\.id))
      }
      .softEdges()
      .onAppear {
        if let playing = sound.playing { list.scrollTo(playing.id, anchor: .center) }
      }
    }
    .onChange(of: isThrowing) { asking = nil }
  }

  private func row(_ day: EpisodeDay) -> some View {
    EpisodeRow(
      day: day, track: show.track(day.episode), sound: sound,
      does: !isThrowing ? .play : asking == day.id ? .ask : .throwAway,
      press: { isThrowing ? asking = day.id : play(day.episode) },
      answer: { isSure in isSure ? finish(day.id) : (asking = nil) }
    )
    .disabled(isBusy)
  }

  // The next older one plays by itself after this one
  private func play(_ episode: Episode) {
    let older = days.map(\.episode).drop { $0.id != episode.id }.dropFirst()
    sound.toggle(show.track(episode), then: older.map(show.track))
  }

  private func finish(_ episode: Episode.ID) {
    isBusy = true
    Task {
      await throwAway(episode)
      asking = nil
      isBusy = false
    }
  }
}
