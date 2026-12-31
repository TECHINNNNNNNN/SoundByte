import SwiftUI

struct ListenButton: View {
  let sound: Sound

  private var words: String {
    switch sound.state {
    case .stopped: "Listen"
    case .loading: "One moment"
    case .playing: "Stop"
    }
  }

  var body: some View {
    VStack(spacing: 12) {
      Button(words, action: sound.toggle)
        .font(.largeTitle)
      if sound.hasFailed {
        Text("Can't play it. Please try again.")
      }
    }
  }
}
