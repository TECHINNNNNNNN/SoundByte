import SwiftUI

// The back of a calendar page, stuck under the telephone when something needs you
struct Slip: View {
  let note: Note
  let press: () -> Void

  var body: some View {
    ZStack(alignment: .topLeading) {
      Image(.slip)
        .resizable()
        .onPhoto(x: 160, y: 740, width: 700, height: 330)
        .accessibilityHidden(true)
      Sheet(place: .slip) {
        if note.act != nil {
          Button(action: press) { words }
            .buttonStyle(Pressed())
        } else {
          words
        }
      }
    }
    .onAppear { AccessibilityNotification.Announcement(note.rawValue).post() }
  }

  private var words: some View {
    VStack(alignment: .leading, spacing: 2) {
      Hand(note.rawValue, .pencil, lineHeight: 1.24)
      if let act = note.act {
        Hand(act, .red, lineHeight: 1.24)
          .underlined(.red)
      }
    }
    .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
  }
}
