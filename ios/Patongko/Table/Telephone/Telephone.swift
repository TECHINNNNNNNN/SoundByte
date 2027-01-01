import SwiftUI

// The old telephone plays the newest episode, and stops whatever is playing.
// It rings twice, without a sound, when there's an episode they haven't played yet.
struct Telephone: View {
  let newest: Track?
  let sound: Sound

  @Environment(\.accessibilityReduceMotion) private var reduceMotion
  @AppStorage("newestHeard") private var heard = ""
  @State private var ring = 0.0

  var body: some View {
    ZStack {
      Handset()
        .modifier(Ring(time: ring))
        .accessibilityHidden(true)
      Dial(words: words)
        .animation(.easeOut(duration: 0.2), value: words)
      Button(label, action: press)
        .buttonStyle(Outline())
        .accessibilityLabel(label)
        .disabled(sound.playing == nil && newest == nil)
        .onPhoto(x: 0, y: 118, width: 714, height: 782)
    }
    .task(id: newest?.id) { await ringTwice() }
    .onChange(of: sound.playing) {
      if let newest, sound.playing == newest { heard = newest.id }
    }
  }

  private var words: [String] {
    if sound.playing != nil { return ["Hang", "up"] }
    return newest == nil ? [] : ["Listen"]
  }

  private var label: String {
    if sound.playing != nil { return "Hang up" }
    return newest.map { "Listen to the newest episode of \($0.name)" } ?? "Nothing to play yet"
  }

  private func press() {
    if sound.playing != nil {
      sound.stop()
    } else if let newest {
      sound.toggle(newest)
    }
  }

  private func ringTwice() async {
    guard let newest, newest.id != heard, !reduceMotion else { return }
    for pause in [0.4, 2.2] {
      do { try await Task.sleep(for: .seconds(pause)) } catch { return }
      ring = 0
      withAnimation(.linear(duration: 1)) { ring = 1 }
    }
  }
}

// The outline of the telephone, so you can press all of it and nothing next to it. You feel a small tap.
private struct Outline: ButtonStyle {
  func makeBody(configuration: Configuration) -> some View {
    Color.clear
      .contentShape(PhoneShape())
      .sensoryFeedback(.impact, trigger: configuration.isPressed) { _, isPressed in isPressed }
  }
}

private struct PhoneShape: Shape {
  private let corners: [(CGFloat, CGFloat)] = [
    (0, 0.227), (0.106, 0.055), (0.468, 0), (0.852, 0.035), (1, 0.158), (0.979, 0.348), (0.915, 0.365),
    (0.947, 0.88), (0.277, 0.891), (0.234, 1), (0.043, 0.966),
  ]

  func path(in room: CGRect) -> Path {
    var path = Path()
    path.addLines(corners.map { CGPoint(x: $0.0 * room.width, y: $0.1 * room.height) })
    path.closeSubpath()
    return path
  }
}
