import SwiftUI

// Erases your account for good, once you've typed your email
struct DeletePaper: View {
  let email: String
  let isPaying: Bool
  let erase: (_ typed: String) async throws -> Void
  let back: () -> Void

  @Environment(\.em) private var em
  @State private var typed = ""
  @State private var isBusy = false
  @State private var trouble = ""

  var body: some View {
    VStack(alignment: .leading, spacing: 0) {
      Title("Delete account")
      About(
        "This erases your shows, episodes and chats for good."
          + (isPaying ? " Pro ends right away, and the rest of the month is not paid back." : "")
      )
      TextBox(label: "Type \(email)", example: "", text: $typed, next: closeKeyboard)
        .keyboardType(.emailAddress)
        .textInputAutocapitalization(.never)
        .autocorrectionDisabled()
        .submitLabel(.done)
      if !trouble.isEmpty {
        Trouble(trouble)
          .transition(.opacity)
      }
      Sure(question: "Are you sure?", words: (yes: "Delete forever", no: "No, keep it"), yes: press, no: back)
        .disabled(isBusy)
    }
    .onWholeSheet()
    .animation(.easeOut(duration: 0.25), value: trouble)
  }

  private func press() {
    closeKeyboard()
    guard typed.trimmingCharacters(in: .whitespaces).lowercased() == email.lowercased() else {
      return trouble = "Type \(email) first, so we know you mean it."
    }
    trouble = ""
    isBusy = true
    Task {
      do {
        try await erase(typed)
      } catch {
        trouble = error.localizedDescription
      }
      isBusy = false
    }
  }
}
