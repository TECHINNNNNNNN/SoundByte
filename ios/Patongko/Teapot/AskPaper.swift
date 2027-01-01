import SwiftUI

// Ask something about the news, or go on with an earlier chat. It's a whole sheet from the start, like the chat itself,
// so asking doesn't change the paper, only what's on it.
struct AskPaper: View {
  @Bindable var talks: Talks
  let open: (Talk.ID) -> Void

  @Environment(\.em) private var em
  @State private var isBusy = false
  @State private var trouble = ""
  @FocusState private var isTyping: Bool

  var body: some View {
    VStack(alignment: .leading, spacing: 0) {
      Title("Ask me anything")
      About("Ask about the news, or tell me what show you want and I'll write it down.")
      TextBox(
        label: "Your question", hidesLabel: true, example: "Serie A gossip, every Monday at 7",
        text: $talks.question, most: Talks.longest, next: ask
      )
      .focused($isTyping)
      .submitLabel(.send)
      if !trouble.isEmpty {
        Trouble(trouble)
          .transition(.opacity)
      }
      SendButton(name: "Ask", isSending: isBusy, send: ask)
        .padding(.top, em * 0.3)

      if !talks.earlier.isEmpty { earlier.transition(.opacity) }
    }
    .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
    // Pressing the bare paper closes the keyboard
    .background { Color.clear.contentShape(Rectangle()).onTapGesture { isTyping = false } }
    .animation(.easeOut(duration: 0.25), value: trouble)
    .animation(.easeOut(duration: 0.4), value: talks.earlier.isEmpty)
    .task {
      do {
        try await talks.lookBack()
      } catch {
        // With the chats from the last time on the paper, it can wait until they ask something
        if talks.earlier.isEmpty, !Task.isCancelled { trouble = error.localizedDescription }
      }
    }
  }

  private var earlier: some View {
    VStack(alignment: .leading, spacing: 0) {
      Fact("We talked about")
        .padding(.top, em * 1.1)
      ScrollView {
        LazyVStack(alignment: .leading, spacing: 0) {
          ForEach(talks.earlier) { talk in
            Button { open(talk.id) } label: {
              Hand(talk.name(), .blue, lines: 1)
                .underlined(.blue)
                .frame(maxWidth: .infinity, minHeight: 44, alignment: .leading)
            }
            .buttonStyle(Pressed())
          }
        }
      }
      .scrollIndicators(.hidden)
      .scrollDismissesKeyboard(.immediately)
      .softEdges()
    }
  }

  private func ask() {
    let question = talks.question.trimmingCharacters(in: .whitespaces)
    if question.isEmpty { return isTyping = true }
    if isBusy { return }

    isTyping = false
    trouble = ""
    isBusy = true
    Task {
      do {
        let talk = try await talks.start(with: question)
        talks.question = ""
        open(talk)
      } catch {
        trouble = error.localizedDescription
      }
      isBusy = false
    }
  }
}
