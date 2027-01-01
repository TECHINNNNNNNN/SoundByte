import SwiftUI

// One show in your hand: what it is, its newest episode, and what you can do with it
struct ShowPaper: View {
  let show: Show
  let shows: Shows
  let sound: Sound
  let openEpisodes: () -> Void
  let change: () -> Void
  let throwAway: () async throws -> Void

  @Environment(Profile.self) private var profile
  @State private var trouble = ""
  @State private var isAsking = false // Whether they're sure
  @State private var isBusy = false

  var body: some View {
    ViewThatFits(in: .vertical) {
      lines
      ScrollView { lines }.scrollIndicators(.hidden)
    }
    .animation(.easeOut(duration: 0.2), value: isAsking)
    // Here they read why an episode didn't work, so the slip on the table can go
    .onChange(of: shows.failed, initial: true) {
      guard let failed = shows.failed, failed.show == show.id else { return }
      say(failed.reason)
      shows.forgetFailed()
    }
  }

  private var lines: some View {
    let mayBeOld = shows.mayBeOld // Then there's probably a newer episode, so the lines about that stay empty for a moment

    return VStack(alignment: .leading, spacing: 0) {
      Title(show.title)
      About(show.searchQuery)
      Fact(show.voices)
      Fact(show.rhythm)
      Fact(mayBeOld ? " " : show.progress?.words ?? show.next(emailConfirmed: profile.emailConfirmed))
      Fact(soFar)
      if !trouble.isEmpty {
        Trouble(trouble)
          .transition(.opacity)
      }

      if let newest = show.deliveries.first {
        PlayRow(
          words: "Listen to the newest", day: newest.createdAt.day(), track: show.track(newest), sound: sound
        )
        .padding(.top, 8)
        .opacity(mayBeOld ? 0 : 1)
        .animation(.easeOut(duration: 0.4), value: mayBeOld)
        .disabled(mayBeOld)
      }
      // The question lies where the buttons are, so the paper keeps its size
      ZStack(alignment: .topLeading) {
        tools
          .opacity(isAsking ? 0 : 1)
          .disabled(isAsking)
        if isAsking {
          Sure(question: question, yes: { attempt(throwAway) }, no: { isAsking = false })
            .transition(.opacity)
        }
      }
      .disabled(isBusy)
      .padding(.top, 10)
    }
    .frame(maxWidth: .infinity, alignment: .leading)
  }

  private var tools: some View {
    // Five in a row are too small for a thumb
    let inARow = show.deliveries.isEmpty ? 4 : 3

    return LazyVGrid(columns: Array(repeating: GridItem(spacing: 0, alignment: .top), count: inARow), spacing: 4) {
      if !show.deliveries.isEmpty {
        Tool(drawing: .list, name: "All episodes", action: openEpisodes)
      }
      Tool(drawing: .plus, name: "Make one now", action: makeOne)
        .disabled(show.progress != nil)
      Tool(drawing: .pencil, name: "Change", action: change)
      Tool(drawing: show.isActive ? .pause : .start, name: show.isActive ? "Pause the show" : "Start it again") {
        attempt { try await shows.turn(show.id, on: !show.isActive) }
      }
      Tool(drawing: .bin, name: "Throw away") { isAsking = true }
    }
  }

  private var soFar: String {
    switch show.episodeCount {
    case 0: "No episodes yet"
    case 1: "1 episode so far"
    default: "\(show.episodeCount) episodes so far"
    }
  }

  private var question: String {
    show.episodeCount == 0 ? "Throw this show away?" : "Throw this show and its episodes away?"
  }

  // The whole paper grows softly with the words
  private func say(_ words: String) {
    withAnimation(.easeOut(duration: 0.25)) { trouble = words }
  }

  private func makeOne() {
    say("")
    Task { await shows.makeOne(of: show.id) }
  }

  private func attempt(_ work: @escaping () async throws -> Void) {
    say("")
    isBusy = true
    Task {
      do {
        try await work()
      } catch {
        say(error.localizedDescription)
        isAsking = false
      }
      isBusy = false
    }
  }
}
