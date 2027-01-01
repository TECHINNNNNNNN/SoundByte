import SwiftUI

// Makes a text field look like handwriting in one of the painted boxes.
// The pen goes around the box once more while you type in it.
struct InkBox: ViewModifier {
  // The colour of the pen that wrote in the book
  static let ink = Color(red: 0.27, green: 0.25, blue: 0.47)

  @Environment(\.pixel) private var pixel
  let isTyping: Bool

  func body(content: Content) -> some View {
    content
      .textInputAutocapitalization(.never)
      .autocorrectionDisabled()
      .font(.custom("BradleyHandITCTT-Bold", fixedSize: 72 * pixel))
      .foregroundStyle(Self.ink)
      .tint(Self.ink)
      .padding(.horizontal, 36 * pixel)
      .frame(maxWidth: .infinity, maxHeight: .infinity)
      .contentShape(Rectangle())
      .overlay {
        PenBox()
          .stroke(Self.ink.opacity(0.85), style: StrokeStyle(lineWidth: 5 * pixel, lineCap: .round))
          .opacity(isTyping ? 1 : 0)
          .allowsHitTesting(false)
      }
  }
}
