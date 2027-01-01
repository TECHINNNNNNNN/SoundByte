import SwiftUI

extension View {
  // Says where the top edge of the keyboard goes, each time it opens, closes or changes
  func onKeyboardMove(_ moved: @escaping (CGFloat) -> Void) -> some View {
    onReceive(NotificationCenter.default.publisher(for: UIResponder.keyboardWillChangeFrameNotification)) { note in
      if let keyboard = note.userInfo?[UIResponder.keyboardFrameEndUserInfoKey] as? CGRect {
        moved(keyboard.minY)
      }
    }
  }
}
