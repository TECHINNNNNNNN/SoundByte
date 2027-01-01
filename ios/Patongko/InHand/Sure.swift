import SwiftUI

// Asks before something is gone for good
struct Sure: View {
  let question: String
  var words = (yes: "Yes, throw it away", no: "No, keep it")
  let yes: () -> Void
  let no: () -> Void

  @Environment(\.em) private var em

  var body: some View {
    VStack(alignment: .leading, spacing: 0) {
      Hand(question, .name, lineHeight: 1.4)
      HStack(spacing: em) {
        Answer(words: words.yes, action: yes)
        Answer(words: words.no, action: no)
      }
    }
    .padding(.top, 8)
    .onAppear { AccessibilityNotification.Announcement(question).post() }
  }
}

// A word in blue pen that you can press
struct Answer: View {
  let words: String
  let action: () -> Void

  @Environment(\.isEnabled) private var isEnabled

  var body: some View {
    Button(action: action) {
      Hand(words, .blue)
        .underlined(.blue)
        .frame(minWidth: 44, minHeight: 44) // A finger needs more room than an eye
    }
    .buttonStyle(Pressed())
    .opacity(isEnabled ? 1 : 0.4)
    // Only when it takes a while, or it would flicker
    .animation(.easeOut(duration: 0.2).delay(isEnabled ? 0 : 0.3), value: isEnabled)
  }
}
