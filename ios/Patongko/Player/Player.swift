import AVFoundation
import SwiftUI

// Their newest episode, and a button to hear it
struct Player: View {
  let newestEpisode: () async throws -> Episode?
  let logOut: () async -> Void

  @Environment(\.scenePhase) private var scenePhase
  @State private var episode: Episode?
  @State private var sound = Sound()
  @State private var isLoaded = false
  @State private var problem: String?

  var body: some View {
    VStack(spacing: 40) {
      if let episode {
        VStack(spacing: 12) {
          Text(episode.title).font(.title2).bold()
          if let hook = episode.hook { Text(hook) }
        }
        ListenButton(sound: sound)
      } else if let problem {
        Text(problem)
        Button("Try again") { Task { await load() } }
      } else if isLoaded {
        Text("No episodes yet")
      } else {
        ProgressView()
      }

      Button("Log out") { Task { await logOut() } }
    }
    .multilineTextAlignment(.center)
    .padding(32)
    // Each time the app opens, so this morning's episode is there without a restart
    .task(id: scenePhase) {
      if scenePhase == .active { await load() }
    }
    .onReceive(NotificationCenter.default.publisher(for: AVPlayerItem.didPlayToEndTimeNotification)) { _ in
      sound.rewind()
    }
  }

  private func load() async {
    problem = nil
    do {
      let newest = try await newestEpisode()
      isLoaded = true
      // Never cut off what they're listening to
      if newest == episode || sound.state != .stopped { return }
      episode = newest
      if let newest { sound.load(newest.audio) }
    } catch {
      problem = error.localizedDescription
    }
  }
}
