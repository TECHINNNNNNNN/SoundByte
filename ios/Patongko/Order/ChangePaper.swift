import SwiftUI

// The paper for changing a show you already have
struct ChangePaper: View {
  let timeZone: String
  let save: (Order) async throws -> Void
  let back: () -> Void

  @State private var order: Order

  init(show: Show, save: @escaping (Order) async throws -> Void, back: @escaping () -> Void) {
    timeZone = show.timezone
    self.save = save
    self.back = back
    _order = State(initialValue: Order(for: show))
  }

  var body: some View {
    VStack(alignment: .leading, spacing: 0) {
      Title("Change this show")
      ShowForm(
        order: $order, timeZone: timeZone, button: "Save the changes", send: { try await save(order) }, back: back
      )
    }
  }
}
