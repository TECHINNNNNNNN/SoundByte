import SwiftUI

extension View {
  // The first tap in a text box can leave the cursor before the words, and then the delete key does nothing.
  // So they go on after the last word. Tapping again still puts the cursor where they want it.
  func startsAtTheEnd() -> some View {
    onReceive(NotificationCenter.default.publisher(for: UITextView.textDidBeginEditingNotification)) { note in
      guard let box = note.object as? UITextView else { return }
      Task { // After the tap itself has placed the cursor
        if box.selectedRange == NSRange() { box.selectedRange.location = box.text.utf16.count }
      }
    }
  }
}
