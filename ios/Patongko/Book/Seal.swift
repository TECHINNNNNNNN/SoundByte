import SwiftUI

// The red seal, "Log in" or "Sign up". It's already in the photo, so this is only the button on top of it.
struct Seal: View {
  let name: String
  let isSending: Bool
  let press: () -> Void

  private let wetInk = Color(red: 0.43, green: 0.08, blue: 0.04)

  var body: some View {
    Button(name, action: press)
      .buttonStyle(Soak(color: wetInk, margin: CGSize(width: 20, height: 18), blur: 14, isSending: isSending))
      .accessibilityLabel(isSending ? "One moment" : name)
      .onPhoto(x: 231, y: 2561, width: 614, height: 197)
  }
}
