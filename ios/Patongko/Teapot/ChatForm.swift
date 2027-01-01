import SwiftUI

// What you can do with a chat: ask more, or say what should be different about the show that's on it
struct ChatForm: View {
  static let box = "box" // To scroll to

  let talk: Talk
  let hasShow: Bool
  let say: (_ words: String) -> Void
  let back: () -> Void
  let throwAway: () async throws -> Void

  @Environment(\.em) private var em
  @Environment(\.isEnabled) private var isEnabled // Not while an answer is coming
  @State private var extra: Extra?
  @State private var words = ""
  @State private var trouble = ""
  @State private var isAsking = false // Whether they're sure
  @State private var isBusy = false
  @FocusState private var isTyping: Bool

  // The button that depends on what was said last
  private enum Extra: Equatable { case podcast, again(String) }

  var body: some View {
    VStack(alignment: .leading, spacing: 0) {
      VStack(alignment: .leading, spacing: 0) {
        TextBox(
          label: hasShow ? "What should be different?" : "Ask more about it", hidesLabel: true,
          example: hasShow ? "Make it shorter" : "Ask more about it", text: $words, most: Talks.longest, next: send
        )
        .focused($isTyping)
        .submitLabel(.send)
        // A paper has one red thing to press, and with a show on it that's ordering it
        if hasShow {
          Answer(words: "Change it", action: send)
        } else {
          SendButton(name: "Ask", isSending: false, send: send)
        }
      }
      .padding(.bottom, em * 0.3)
      .id(Self.box)

      if !trouble.isEmpty {
        Trouble(trouble)
          .transition(.opacity)
      }
      // The question lies where the buttons are, so nothing moves
      ZStack(alignment: .topLeading) {
        tools
          .opacity(isAsking ? 0 : 1)
          .disabled(isAsking)
        if isAsking {
          Sure(question: "Throw this chat away for good?", yes: finish, no: { isAsking = false })
            .transition(.opacity)
        }
      }
      .disabled(isBusy)
      .padding(.top, 6)
    }
    .animation(.easeOut(duration: 0.2), value: isAsking)
    .animation(.easeOut(duration: 0.25), value: trouble)
    // When they ask something, all of this fades away. It shouldn't change on the way out.
    .onChange(of: isEnabled ? extraNow : extra, initial: true) { _, now in extra = now }
  }

  private var extraNow: Extra? {
    talk.canBecomePodcast ? .podcast : talk.unanswered.map { .again($0.content) }
  }

  private var tools: some View {
    LazyVGrid(columns: Array(repeating: GridItem(spacing: 0, alignment: .top), count: 3), spacing: 4) {
      switch extra {
      case .podcast: Tool(drawing: .headphones, name: Talks.podcast) { say(Talks.podcast) }
      case .again(let question): Tool(drawing: .again, name: "Try again") { say(question) }
      case nil: EmptyView()
      }
      Tool(drawing: .back, name: "Ask something else", action: back)
      Tool(drawing: .bin, name: hasShow ? "Throw the chat away" : "Throw away") { isAsking = true }
    }
  }

  private func send() {
    let question = words.trimmingCharacters(in: .whitespaces)
    if question.isEmpty { return isTyping = true }
    isTyping = false
    words = ""
    trouble = ""
    say(question)
  }

  private func finish() {
    trouble = ""
    isBusy = true
    Task {
      do {
        try await throwAway()
      } catch {
        trouble = error.localizedDescription
        isAsking = false
      }
      isBusy = false
    }
  }
}
