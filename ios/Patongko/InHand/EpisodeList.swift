import SwiftUI

// The episodes under each other, with the month above each part. It opens at the one that's playing.
struct EpisodeList: View {
  static let edge: CGFloat = 10 // Where the list softly disappears at the top and the bottom

  let show: Show
  let months: [Month]
  let sound: Sound

  @Environment(\.em) private var em

  var body: some View {
    ScrollViewReader { list in
      ScrollView {
        LazyVStack(alignment: .leading, spacing: 0) {
          ForEach(months) { month in
            if let name = month.name {
              Hand(name, .name)
                .padding(.top, month.id == months.first?.id ? 0 : em * 0.9)
                .padding(.bottom, em * 0.1)
                .accessibilityAddTraits(.isHeader)
            }
            ForEach(month.days) { day in
              EpisodeRow(day: day, track: show.track(day.episode), sound: sound) { play(day.episode) }
                .id(day.id)
            }
          }
        }
      }
      .contentMargins(.vertical, Self.edge)
      .mask { softEdges }
      .onAppear {
        if let playing = sound.playing { list.scrollTo(playing.id, anchor: .center) }
      }
    }
  }

  // The next older one plays by itself after this one
  private func play(_ episode: Episode) {
    let older = months.flatMap(\.days).map(\.episode).drop { $0.id != episode.id }.dropFirst()
    sound.toggle(show.track(episode), then: older.map(show.track))
  }

  private var softEdges: some View {
    VStack(spacing: 0) {
      LinearGradient(colors: [.clear, .black], startPoint: .top, endPoint: .bottom).frame(height: Self.edge)
      Color.black
      LinearGradient(colors: [.black, .clear], startPoint: .top, endPoint: .bottom).frame(height: Self.edge)
    }
  }
}
