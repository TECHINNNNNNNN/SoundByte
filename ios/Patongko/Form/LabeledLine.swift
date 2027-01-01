import SwiftUI

// A word at the start of a line, and next to it what there is to pick
struct LabeledLine<Content: View>: View {
  let label: String
  @ViewBuilder let content: Content

  @Environment(\.em) private var em

  var body: some View {
    HStack(alignment: .top, spacing: 0) {
      Hand(label, .name, size: 0.92)
        .frame(width: em * 4.2, height: TickBox.height, alignment: .leading)
        .accessibilityHidden(true)
      content
        .frame(maxWidth: .infinity, minHeight: TickBox.height, alignment: .leading)
    }
  }
}
