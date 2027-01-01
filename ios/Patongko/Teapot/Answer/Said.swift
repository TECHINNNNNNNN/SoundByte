import SwiftUI

// One thing that was said: your question in pen, or the answer in pencil, with its podcast if it has one
struct Said: View {
  let message: Message
  let talk: Talk.ID
  let isComing: Bool
  let sound: Sound

  @Environment(\.em) private var em

  var body: some View {
    if message.isMine {
      Hand(message.content, .name, lineHeight: message.content.isThai ? 1.55 : 1.35)
        .padding(.top, 10)
        .accessibilityAddTraits(.isHeader)
    } else {
      let paragraphs = message.content.paragraphs

      VStack(alignment: .leading, spacing: em * 0.46) {
        ForEach(Array(paragraphs.enumerated()), id: \.offset) { number, text in
          Paragraph(text, isComing: isComing, isLast: number == paragraphs.count - 1)
        }
        if let clip = message.clip {
          PlayRow(
            words: "Listen to the clip",
            track: Track(id: message.id, from: talk, name: "Your clip", made: nil, file: clip),
            sound: sound
          )
          .transition(.opacity)
        }
      }
      .padding(EdgeInsets(top: 6, leading: 0, bottom: 14, trailing: 0))
    }
  }
}
