import SwiftUI

// Boxes to tick, and only one of them at a time
struct Choice<ID: Hashable>: View {
  let label: String
  let options: [Option<ID>]
  @Binding var picked: ID

  @Environment(\.em) private var em

  var body: some View {
    VStack(alignment: .leading, spacing: 0) {
      LabeledLine(label: label) {
        Wrap(gap: em * 0.7) {
          ForEach(options) { option in
            TickBox(name: option.name, isTicked: option.id == picked) { picked = option.id }
          }
        }
      }
      if options.contains(where: { $0.hint != nil }) {
        Hand(options.first { $0.id == picked }?.hint ?? " ", .pencil, size: 0.82, lineHeight: 1.3)
          // Always room for two lines, so nothing under it moves
          .frame(height: em * 0.82 * 1.3 * 2, alignment: .top)
          .padding(.bottom, em * 0.3)
          .animation(.easeOut(duration: 0.25), value: picked)
      }
    }
    .accessibilityElement(children: .contain)
    .accessibilityLabel(label)
    .sensoryFeedback(.selection, trigger: picked)
  }
}
