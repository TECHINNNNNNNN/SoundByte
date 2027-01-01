import SwiftUI

// What the shop knows about you, the same as on the website
struct PrivacyPaper: View {
  let back: () -> Void

  private let words = PrivacyWords.ours

  var body: some View {
    VStack(alignment: .leading, spacing: 0) {
      Title(words.title)
      ScrollView {
        VStack(alignment: .leading, spacing: 0) {
          line(words.about)
          ForEach(words.parts, id: \.title) { part in
            Hand(part.title, .name, size: 1.03, lineHeight: 1.35)
              .padding(.top, 12)
              .accessibilityAddTraits(.isHeader)
            ForEach(part.lines, id: \.self, content: line)
          }
          line(words.changed)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
      }
      .scrollIndicators(.hidden)
      .softEdges()
      Tool(drawing: .back, name: "Back", action: back)
        .padding(.top, 6)
    }
  }

  private func line(_ text: String) -> some View {
    Paragraph(ours: text)
      .padding(EdgeInsets(top: 6, leading: 0, bottom: 14, trailing: 0))
  }
}
