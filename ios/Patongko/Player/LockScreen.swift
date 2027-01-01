import MediaPlayer

// The name, the picture and the buttons on the lock screen. Headphones and cars use the same buttons.
final class LockScreen {
  private let session: MPNowPlayingSession

  init(for sound: Sound) {
    session = MPNowPlayingSession(players: [sound.player])
    session.automaticallyPublishesNowPlayingInfo = true // How far it is and whether it's playing

    func press(_ button: MPRemoteCommand, _ action: @escaping (Sound, MPRemoteCommandEvent) -> Void) {
      button.addTarget { [weak sound] event in
        guard let sound, sound.track != nil else { return .noActionableNowPlayingItem }
        action(sound, event)
        return .success
      }
    }

    let buttons = session.remoteCommandCenter
    press(buttons.playCommand) { sound, _ in sound.resume() }
    press(buttons.pauseCommand) { sound, _ in sound.stop() }
    press(buttons.togglePlayPauseCommand) { sound, _ in sound.playing == nil ? sound.resume() : sound.stop() }

    buttons.skipBackwardCommand.preferredIntervals = [15]
    press(buttons.skipBackwardCommand) { sound, _ in sound.skip(-15) }
    buttons.skipForwardCommand.preferredIntervals = [15]
    press(buttons.skipForwardCommand) { sound, _ in sound.skip(15) }

    press(buttons.changePlaybackPositionCommand) { sound, event in
      guard let event = event as? MPChangePlaybackPositionCommandEvent else { return }
      sound.seek(to: event.positionTime)
    }
  }

  func show(_ track: Track, on item: AVPlayerItem) {
    item.nowPlayingInfo = [
      MPMediaItemPropertyTitle: track.name,
      MPMediaItemPropertyArtist: track.made?.day() ?? "Patongko",
      MPMediaItemPropertyArtwork: Self.cover,
    ]
    session.becomeActiveIfPossible()
  }

  private static let cover: MPMediaItemArtwork = {
    let cat = UIImage(resource: .cover)
    // Sendable, because iOS asks for the picture on a thread of its own
    return MPMediaItemArtwork(boundsSize: cat.size) { @Sendable _ in cat }
  }()
}
