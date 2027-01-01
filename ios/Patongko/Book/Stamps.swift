import SwiftUI

// The two paper stamps in the photo, to log in or sign up with Google or GitHub
struct Stamps: View {
  let sending: Provider?
  let press: (Provider) -> Void

  var body: some View {
    stamp(.google, "Continue with Google", CGRect(x: 833, y: 2768, width: 165, height: 151))
    stamp(.github, "Continue with GitHub", CGRect(x: 1020, y: 2770, width: 164, height: 151))
  }

  private func stamp(_ provider: Provider, _ name: String, _ place: CGRect) -> some View {
    let isSending = sending == provider
    let damp = Color(red: 0.62, green: 0.5, blue: 0.4)
    let extra: CGFloat = 8 // A finger needs more room than the stamp has
    return Button(name) { press(provider) }
      .buttonStyle(Soak(color: damp, margin: CGSize(width: extra + 4, height: extra + 4), blur: 3, isSending: isSending))
      .accessibilityLabel(isSending ? "One moment" : name)
      .onPhoto(place.insetBy(dx: -extra, dy: -extra))
  }
}
