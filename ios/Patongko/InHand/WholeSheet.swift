import SwiftUI

extension View {
  // Starts at the top of a whole sheet, so the keyboard only comes over the empty part.
  // Pressing the bare paper closes the keyboard.
  func onWholeSheet() -> some View {
    frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
      .background { Color.clear.contentShape(Rectangle()).onTapGesture(perform: closeKeyboard) }
  }
}
