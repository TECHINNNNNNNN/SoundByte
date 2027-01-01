import SwiftUI

// Emails you a link to choose a new password
struct ForgotPaper: View {
  let send: (_ email: String) async throws -> Void

  @Environment(\.em) private var em
  @State private var email: String
  @State private var sentTo: String?
  @State private var isSending = false
  @State private var trouble = ""
  @FocusState private var isTyping: Bool

  init(email: String, send: @escaping (_ email: String) async throws -> Void) {
    self.send = send
    _email = State(initialValue: email)
  }

  var body: some View {
    ZStack(alignment: .topLeading) {
      if let sentTo {
        sent(to: sentTo)
      } else {
        form
      }
    }
    .onWholeSheet()
    .animation(.easeOut(duration: 0.25), value: trouble)
  }

  private var form: some View {
    VStack(alignment: .leading, spacing: 0) {
      Title("Forgot your password?")
      About("We'll email you a link for a new one.")
      TextBox(label: "Your email", example: "", text: $email, next: press)
        .focused($isTyping)
        .keyboardType(.emailAddress)
        .textContentType(.username)
        .textInputAutocapitalization(.never)
        .autocorrectionDisabled()
        .submitLabel(.send)
      if !trouble.isEmpty {
        Trouble(trouble)
          .transition(.opacity)
      }
      SendButton(name: "Send the link", isSending: isSending, send: press)
        .padding(.top, em * 0.3)
    }
  }

  // It doesn't say if there is an account, because anyone can type any email here
  private func sent(to email: String) -> some View {
    VStack(alignment: .leading, spacing: 0) {
      Title("Look in your inbox")
      About("If \(email) has an account, a link is on its way. It works once, for an hour.")
      About("Can't find it? Look in spam.")
    }
    .onAppear { AccessibilityNotification.Announcement("Look in your inbox").post() }
  }

  private func press() {
    let email = email.trimmingCharacters(in: .whitespaces)
    if email.isEmpty { return isTyping = true }
    if isSending { return }

    isTyping = false
    guard email.contains("@") else { return trouble = "Please check your email address." }
    trouble = ""
    isSending = true
    Task {
      do {
        try await send(email)
        withAnimation(.easeOut(duration: 0.4)) { sentTo = email }
      } catch {
        trouble = error.localizedDescription
      }
      isSending = false
    }
  }
}
