import SwiftUI

// The bills on the table, one for each show, in a row that you swipe
struct Bills: View {
  let shows: [Show]
  let mayBeOld: Bool
  let emailConfirmed: Bool
  let sound: Sound
  @Binding var held: Held?

  @Environment(\.pixel) private var pixel
  @State private var front: Show.ID?

  private let pictures: [ImageResource] = [.bill1, .bill2, .bill3]
  private let step: CGFloat = 1064 // From one bill to the next

  var body: some View {
    ScrollView(.horizontal) {
      HStack(spacing: 0) {
        ForEach(Array(shows.enumerated()), id: \.element.id) { number, show in
          Bill(
            show: show, mayBeOld: mayBeOld, emailConfirmed: emailConfirmed, picture: pictures[number % 3], sound: sound,
            held: $held
          )
          .frame(width: step * pixel, alignment: .leading)
        }
      }
      .scrollTargetLayout()
      .animation(.easeOut(duration: 0.4), value: shows.map(\.id))
    }
    .scrollIndicators(.hidden)
    .scrollTargetBehavior(.viewAligned)
    .scrollBounceBehavior(.basedOnSize)
    .scrollPosition(id: $front)
    // Leaves room, so the last bill can lie in front too
    .contentMargins(.trailing, (TablePage.photo.width - step) * pixel, for: .scrollContent)
    .onPhoto(x: 0, y: 1032, width: TablePage.photo.width, height: 792)
    // A new show lies in front, and then the row starts at its beginning again
    .onChange(of: shows.first?.id) { front = shows.first?.id }
  }
}
