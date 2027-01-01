import SwiftUI

// One show, written on a bill of the coffee shop. Press it to pick it up.
struct Bill: View {
  let show: Show
  let mayBeOld: Bool
  let emailConfirmed: Bool
  let picture: ImageResource
  let sound: Sound
  @Binding var held: Held?

  @Environment(\.pixel) private var pixel

  var body: some View {
    let isInHand = held?.paper == .show(show.id)

    GeometryReader { bill in
      let open = { held = Held(paper: .show(show.id), spot: spot(on: bill.frame(in: .global))) }

      ZStack(alignment: .topLeading) {
        Image(picture)
          .resizable()
          .accessibilityHidden(true)
        Sheet(place: .bill) {
          BillWriting(
            show: show, next: mayBeOld ? nil : show.next(emailConfirmed: emailConfirmed), sound: sound, open: open
          )
        }
      }
      .compositingGroup() // The ink only mixes with its own paper
      .contentShape(Path(spot(on: bill.frame(in: .local))))
      .onTapGesture(perform: open)
    }
    .frame(width: 1110 * pixel, height: 792 * pixel)
    .opacity(isInHand ? 0 : 1)
    // Gone as soon as the paper lies over it, and back at once
    .animation(isInHand ? .linear(duration: 0.03).delay(0.05) : nil, value: isInHand)
    .sensoryFeedback(.impact, trigger: isInHand) { _, isInHand in isInHand }
  }

  // Where the paper lies. The picture has some table around it.
  private func spot(on bill: CGRect) -> CGRect {
    let paper = Place.bill.paper
    return CGRect(
      x: bill.minX + paper.minX * pixel, y: bill.minY + paper.minY * pixel,
      width: paper.width * pixel, height: paper.height * pixel
    )
  }
}

private struct BillWriting: View {
  let show: Show
  let next: String? // Nil while this may be old. Then there's nothing to listen to either, except what's already playing.
  let sound: Sound
  let open: () -> Void

  @Environment(\.em) private var em
  @Environment(\.sheetWidth) private var sheetWidth

  var body: some View {
    // There's room for three lines, so a name of two leaves one for what it's about
    let hasLongName = HandFont(size: 1.3 * em).width(of: show.title) > sheetWidth

    VStack(alignment: .leading, spacing: 0) {
      Hand(show.title, .name, size: 1.3, lineHeight: 1.25, lines: 2)
        .accessibilityAddTraits([.isHeader, .isButton])
        .accessibilityAction(.default, open) // VoiceOver presses a name, not a whole bill
      Hand(show.searchQuery, .pencil, lines: hasLongName ? 1 : 2)
        .padding(.top, em * 0.15)
      Hand(show.style, .pencil, lines: 1)
        .padding(.top, em * 0.63)
      if let next {
        Hand(next, .pencil, lines: 1)
          .padding(.top, em * 0.13)
      }
      Spacer(minLength: 0)
      if let newest = show.deliveries.first.map(show.track), next != nil || sound.playing == newest {
        ListenButton(track: newest, sound: sound)
      }
    }
    .animation(.easeOut(duration: 0.4), value: next)
  }
}
