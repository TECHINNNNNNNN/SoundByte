import SwiftUI

// The table without anything of yours on it
struct TablePhoto: View {
  var body: some View {
    ZStack {
      Image(.table)
        .resizable()
        .onPhoto(x: 0, y: 0, width: 1520, height: 2688)
      Handset()
    }
    .accessibilityHidden(true)
  }
}
