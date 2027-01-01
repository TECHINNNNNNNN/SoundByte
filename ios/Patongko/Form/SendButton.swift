import SwiftUI

// The red one: the main thing to press on a paper
struct SendButton: View {
  let name: String
  let isSending: Bool
  let send: () -> Void

  @Environment(\.em) private var em

  var body: some View {
    Button(action: send) {
      Hand(name, .red, size: 1.1)
        .circled(.red)
    }
    .buttonStyle(Pressed())
    .disabled(isSending)
    .opacity(isSending ? 0.45 : 1)
    // Only when it takes a while, or it would flicker
    .animation(.easeOut(duration: 0.2).delay(isSending ? 0.3 : 0), value: isSending)
    .padding(.leading, em * -0.5)
  }
}
