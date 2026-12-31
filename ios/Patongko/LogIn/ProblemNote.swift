import SwiftUI

// Red pen next to the seal, when logging in didn't work. The same place and red as on the website.
struct ProblemNote: View {
  @Environment(\.pixel) private var pixel
  let text: String

  var body: some View {
    Text(text)
      .font(.custom("BradleyHandITCTT-Bold", fixedSize: max(13, 52 * pixel)))
      .foregroundStyle(Color(red: 0.64, green: 0.09, blue: 0.06))
      .lineSpacing(-2)
      .minimumScaleFactor(0.8)
      .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
      .rotationEffect(.degrees(-1.5))
      .allowsHitTesting(false)
      .onPhoto(x: 880, y: 2541, width: 400, height: 236)
  }
}
