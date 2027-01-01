import SwiftUI

// What the papers in your hand are written with: a title, what it's about, and facts

struct Title: View {
  let text: String
  init(_ text: String) { self.text = text }

  @Environment(\.sheetWidth) private var sheetWidth

  var body: some View {
    Hand(text, .name, size: 1.32, lineHeight: text.isThai ? 1.55 : 1.3)
      .environment(\.sheetWidth, sheetWidth - 46) // Keeps clear of the X in the corner
      .accessibilityAddTraits(.isHeader)
  }
}

struct About: View {
  let text: String
  init(_ text: String) { self.text = text }

  var body: some View {
    Hand(text, .pencil, lineHeight: text.isThai ? 1.55 : 1.4)
      .padding(EdgeInsets(top: 6, leading: 0, bottom: 14, trailing: 0))
  }
}

struct Fact: View {
  let text: String
  init(_ text: String) { self.text = text }

  var body: some View {
    Hand(text, .pencil, lineHeight: 1.4)
      .padding(.vertical, 2)
      .animation(.easeOut(duration: 0.4), value: text)
  }
}

// What went wrong, in the same words as the server's
struct Trouble: View {
  let text: String
  init(_ text: String) { self.text = text }

  var body: some View {
    Hand(text, .name, lineHeight: 1.35)
      .padding(.vertical, 8)
      .onAppear { AccessibilityNotification.Announcement(text).post() }
  }
}

extension StringProtocol {
  // Then its lines need more room, for the vowels above and under the letters. A price in ฿ doesn't.
  var isThai: Bool { unicodeScalars.contains { (0x0E00...0x0E7F).contains($0.value) && $0 != "฿" } }
}
