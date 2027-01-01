import SwiftUI

// The paper for a new show
struct OrderPaper: View {
  @Binding var order: Order
  let send: () async throws -> Void

  var body: some View {
    VStack(alignment: .leading, spacing: 0) {
      Title("New show")
      ShowForm(order: $order, timeZone: order.timezone ?? "", button: "Order this show", send: send)
    }
  }
}
