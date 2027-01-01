import SwiftUI

// What something is written with
struct Ink: Hashable {
  let color: Color
  var firmness = 0.02 // How much thicker than the font, in em
  var isPencil = false

  static let name = Ink(color: Color(hex: 0x1F1A18), firmness: 0.035)
  static let pencil = Ink(color: Color(hex: 0x424244), firmness: 0.03, isPencil: true)
  static let firmPencil = Ink(color: Color(hex: 0x424244), firmness: 0.06, isPencil: true)
  // The red pen marks the one main thing to press on a paper. Never a name.
  static let red = Ink(color: Color(hex: 0xAB1F18))
  // For everything else you can press
  static let blue = Ink(color: Color(hex: 0x1D3A8A))
  // For what you can press on the brown cardboard
  static let darkBlue = Ink(color: Color(hex: 0x16245C))
}

extension Color {
  init(hex: UInt32) {
    self.init(
      red: Double(hex >> 16 & 0xFF) / 255,
      green: Double(hex >> 8 & 0xFF) / 255,
      blue: Double(hex & 0xFF) / 255
    )
  }
}
