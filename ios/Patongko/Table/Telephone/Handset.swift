import SwiftUI

// The part of the telephone you hold. It isn't in the photo, because it shakes when the telephone rings.
struct Handset: View {
  var body: some View {
    Image(.handset)
      .resizable()
      .onPhoto(x: 40, y: 90, width: 700, height: 330)
  }
}
