import SwiftUI

// What a show is about, how it sounds and when it comes, for a new show or one you're changing
struct ShowForm: View {
  @Binding var order: Order
  let timeZone: String
  let button: String
  let send: () async throws -> Void
  var back: (() -> Void)?

  @Environment(\.em) private var em
  @State private var isSending = false
  @State private var trouble = ""
  @FocusState private var typing: Line?

  private enum Line { case about, name, trouble }

  var body: some View {
    ScrollViewReader { paper in
      ScrollView {
        lines
      }
      .scrollIndicators(.hidden)
      .scrollDismissesKeyboard(.immediately)
      .softEdges()
      .onChange(of: typing) {
        if let typing { withAnimation { paper.scrollTo(typing) } }
      }
      .onChange(of: trouble) {
        if !trouble.isEmpty { withAnimation { paper.scrollTo(Line.trouble, anchor: .center) } }
      }
    }
  }

  private var lines: some View {
    VStack(alignment: .leading, spacing: 0) {
      TextBox(
        label: "What do you want to hear about?", example: "Serie A results and stories", text: $order.searchQuery
      ) { typing = .name }
        .focused($typing, equals: .about)
        .submitLabel(.next)
        .id(Line.about)
      TextBox(label: "Give it a name", example: "Serie A this week", text: $order.title) { typing = nil }
        .focused($typing, equals: .name)
        .submitLabel(.done)
        .id(Line.name)

      Choice(label: "Style", options: Options.moods, picked: $order.mood)
      Choice(label: "Language", options: Options.languages, picked: $order.language)
      if order.language == "thai" {
        Choice(label: "Voices", options: Options.hosts, picked: $order.hosts)
          .transition(.opacity)
      }
      Choice(label: "Every", options: Options.frequencies, picked: $order.frequency)
      Choice(label: "Minutes", options: Options.minutes, picked: $order.audioLength)
      if let rightAway = Binding($order.rightAway) {
        Choice(label: "First one", options: Options.first, picked: rightAway)
      }
      if order.rightAway != true, let hour = Binding($order.preferredHour), let minute = Binding($order.preferredMinute) {
        TimeBox(label: "Arrives at", timeZone: timeZone, hour: hour, minute: minute)
          .transition(.opacity)
      }

      if !trouble.isEmpty {
        Trouble(trouble)
          .id(Line.trouble)
          .transition(.opacity)
      }
      HStack(alignment: .top) {
        SendButton(name: button, isSending: isSending, send: press)
        Spacer()
        if let back {
          Tool(drawing: .back, name: "Back to the show", action: back)
        }
      }
      .padding(.vertical, em * 0.5)
    }
    .frame(maxWidth: .infinity, alignment: .leading)
    // Pressing the bare paper closes the keyboard
    .background { Color.clear.contentShape(Rectangle()).onTapGesture { typing = nil } }
    .animation(.easeOut(duration: 0.25), value: order.language)
    .animation(.easeOut(duration: 0.25), value: order.rightAway)
    .animation(.easeOut(duration: 0.25), value: trouble)
  }

  private func press() {
    if order.ready.searchQuery.isEmpty { return typing = .about }
    if order.ready.title.isEmpty { return typing = .name }

    typing = nil
    trouble = ""
    isSending = true
    Task {
      do {
        try await send()
      } catch {
        trouble = error.localizedDescription
      }
      isSending = false
    }
  }
}
