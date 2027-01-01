import SwiftUI

// Every episode of one show. A short list lies on a small paper, a long one takes the whole screen and scrolls.
// Both have their size from the start, so the paper doesn't jump when the episodes come in.
struct EpisodesPaper: View {
  let show: Show
  let episodes: Episodes
  let sound: Sound
  let back: () -> Void

  @Environment(\.em) private var em

  var body: some View {
    let isShort = show.episodeCount <= Month.shortList

    VStack(alignment: .leading, spacing: 0) {
      Title(show.title)
      Fact(words)

      ZStack(alignment: .topLeading) {
        Color.clear
        if let all = episodes.all {
          EpisodeList(show: show, months: all.months(), sound: sound)
            .transition(.opacity)
        }
      }
      // With room for the line under the one that's playing
      .frame(height: isShort ? CGFloat(show.episodeCount) * EpisodeRow.height + em * 1.3 + EpisodeList.edge * 2 : nil)
      .animation(.easeOut(duration: 0.4), value: episodes.all == nil)

      HStack(alignment: .top, spacing: 0) {
        Tool(drawing: .back, name: "Back to the show", action: back)
        if episodes.cantLoad {
          Tool(drawing: .again, name: "Try again") { Task { await episodes.look() } }
        }
      }
      .padding(.top, 6)
    }
    // Also when a new one comes in while this paper is open
    .task(id: show.deliveries.first?.id) { await episodes.look() }
  }

  // Always one line, so nothing under it moves
  private var words: String {
    guard let all = episodes.all else { return episodes.cantLoad ? "Can't get the episodes" : "One moment" }
    if episodes.cantLoad { return "Can't look for new ones" }
    return switch all.count {
    case 0: "No episodes left"
    case 1: "1 episode"
    default: "\(all.count) episodes, the newest first"
    }
  }
}
