import SwiftUI

// Changes your name
struct NamePaper: View {
  let save: (String) async throws -> Void
  let back: () -> Void

  @Environment(\.em) private var em
  @State private var name: String
  @State private var isSaving = false
  @State private var trouble = ""
  @FocusState private var isTyping: Bool

  init(name: String, save: @escaping (String) async throws -> Void, back: @escaping () -> Void) {
    self.save = save
    self.back = back
    _name = State(initialValue: name)
  }

  var body: some View {
    VStack(alignment: .leading, spacing: 0) {
      Title("Change name")
        .padding(.bottom, em * 0.5)
      TextBox(label: "Your name", example: "", text: $name, most: 50, next: press)
        .focused($isTyping)
        .textContentType(.name)
        .submitLabel(.done)
      if !trouble.isEmpty {
        Trouble(trouble)
          .transition(.opacity)
      }
      HStack(alignment: .top) {
        SendButton(name: "Save", isSending: isSaving, send: press)
        Spacer()
        Tool(drawing: .back, name: "Leave it", action: back)
      }
      .padding(.top, em * 0.3)
    }
    .onWholeSheet()
    .animation(.easeOut(duration: 0.25), value: trouble)
  }

  private func press() {
    let name = name.trimmingCharacters(in: .whitespaces)
    if name.isEmpty { return isTyping = true }
    if isSaving { return }

    isTyping = false
    trouble = ""
    isSaving = true
    Task {
      do {
        try await save(name)
      } catch {
        trouble = error.localizedDescription
      }
      isSaving = false
    }
  }
}
