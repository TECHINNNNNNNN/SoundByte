import SwiftUI

// Every episode of one show. A short list lies on a small paper, a long one takes the whole screen and scrolls.
// Both have their size from the start, so the paper doesn't jump when the episodes come in or when one goes.
struct EpisodesPaper: View {
  let show: Show
  let episodes: Episodes
  let sound: Sound
  let throwAway: (Episode.ID) async throws -> Void
  let back: () -> Void

  @Environment(\.em) private var em
  @State private var rows = 0 // The most there were while this paper is open
  @State private var isThrowing = false
  @State private var cantThrow = false

  var body: some View {
    let rows = max(rows, show.episodeCount)
    let isShort = rows <= EpisodeDay.shortList

    VStack(alignment: .leading, spacing: 0) {
      Title(show.title)
      Fact(words)

      ZStack(alignment: .topLeading) {
        Color.clear
        if let all = episodes.all {
          EpisodeList(show: show, days: all.days(), sound: sound, isThrowing: isThrowing, throwAway: throwAway(_:))
            .transition(.opacity)
        }
      }
      // With room for the line under the one that's playing
      .frame(height: isShort ? CGFloat(rows) * EpisodeRow.height + em * 1.3 + SoftEdges.height * 2 : nil)
      .animation(.easeOut(duration: 0.4), value: episodes.all == nil)

      HStack(alignment: .top, spacing: 0) {
        Tool(drawing: .back, name: "Back to the show", action: back)
        if episodes.cantLoad {
          Tool(drawing: .again, name: "Try again") { Task { await episodes.look() } }
        }
        if episodes.all?.isEmpty == false {
          Tool(drawing: isThrowing ? .done : .bin, name: isThrowing ? "Done" : "Throw some away") {
            isThrowing.toggle()
            cantThrow = false
          }
        }
      }
      .padding(.top, 6)
    }
    // Also when a new one comes in while this paper is open
    .task(id: show.deliveries.first?.id) { await episodes.look() }
    .onChange(of: show.episodeCount, initial: true) { self.rows = rows }
  }

  // Always one line, so nothing under it moves
  private var words: String {
    guard let all = episodes.all else { return episodes.cantLoad ? "Can't get the episodes" : "One moment" }
    if cantThrow { return "That didn't work. Please try again" }
    if episodes.cantLoad { return "Can't look for new ones" }
    return switch all.count {
    case 0: "No episodes left"
    case 1: "1 episode"
    default: "\(all.count) episodes, the newest first"
    }
  }

  private func throwAway(_ episode: Episode.ID) async {
    cantThrow = false
    do {
      try await throwAway(episode)
    } catch {
      cantThrow = true
    }
  }
}
