import SwiftUI

// A line to write on. A longer text goes on under it.
struct TextBox: View {
  let label: String
  var hidesLabel = false
  let example: String
  @Binding var text: String
  var most = 255 // The server's limit for what's on a show
  let next: () -> Void // The return key

  @Environment(\.em) private var em
  @FocusState private var isTyping: Bool

  var body: some View {
    VStack(alignment: .leading, spacing: 0) {
      if !hidesLabel {
        Hand(label, .name, size: 0.92, lineHeight: 1.35)
          .accessibilityHidden(true)
      }
      TextField("", text: $text, prompt: Text(example).foregroundStyle(Ink.blue.color.opacity(0.42)), axis: .vertical)
        .lineLimit(1...4)
        .font(HandFont(size: em * 0.94).font)
        .foregroundStyle(Color(hex: 0x12286A))
        .tint(Ink.blue.color)
        .focused($isTyping)
        .accessibilityLabel(label)
        .frame(minHeight: 34)
        .overlay(alignment: .bottom) {
          Ink.blue.color
            .opacity(isTyping ? 1 : 0.3)
            .frame(height: 1.5)
        }
    }
    .padding(.bottom, em * 0.6)
    .contentShape(Rectangle())
    .onTapGesture { isTyping = true }
    .onChange(of: text) { before, now in
      let isReturn = now.count == before.count + 1 && now.filter(\.isNewline).count > before.filter(\.isNewline).count
      let line = isReturn ? before : now.asLine(atMost: most)
      if line != now { text = line }
      if isReturn { next() } // Last, because it may send the text and empty the box
    }
  }
}

extension String {
  // On one line, and cut off where the server would say it's too long. It counts an emoji as two or more.
  func asLine(atMost most: Int) -> String {
    var line = String(prefix(most).map { $0.isNewline ? " " : $0 })
    while line.utf16.count > most { line.removeLast() }
    return line
  }
}
