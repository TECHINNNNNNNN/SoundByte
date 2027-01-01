import AuthenticationServices
import SwiftUI

// A page of the account book, to log in or to sign up. The boxes and words are in the photo, the rest lies on top.
struct BookForm: View {
  enum Field: Hashable { case name, email, password(isShown: Bool) }

  let account: Account
  @Binding var email: String
  let isCovered: Bool // By a paper
  let forget: () -> Void

  @State private var isNew = false // Then they sign up
  @State private var name = ""
  @State private var password = ""
  @State private var passwordShown = false
  @State private var isSending = false
  @State private var provider: Provider? // While they log in with Google or GitHub
  @State private var problem = ""
  @FocusState private var typing: Field?
  @Environment(\.webAuthenticationSession) private var sheet

  var body: some View {
    BookPhoto(isNew: isNew, isCovered: isCovered) {
      // It's always there, because when a box goes away iOS thinks they're done and asks to save the password
      NameField(name: $name, typing: $typing)
        .onSubmit { typing = .email }
        .opacity(isNew ? 1 : 0)
        .disabled(!isNew)
        .accessibilityHidden(!isNew)
      EmailField(email: $email, typing: $typing)
        .onSubmit { typing = .password(isShown: passwordShown) }
      PasswordField(password: $password, isShown: $passwordShown, isNew: isNew, typing: $typing)
        .onSubmit(send)
      Seal(name: isNew ? "Sign up" : "Log in", isSending: isSending && provider == nil, press: send)
      Stamps(sending: provider, press: open)
      ProblemNote(text: problem)
      BookLinks(isNew: isNew, turn: turn, forget: openForgotten)
        .disabled(isSending)
    }
  }

  // What they typed stays, so nobody types it twice
  private func turn() {
    typing = nil
    problem = ""
    withAnimation(.easeOut(duration: 0.4)) { isNew.toggle() }
  }

  private func openForgotten() {
    typing = nil
    problem = ""
    forget()
  }

  private func send() {
    if isSending { return }
    // The keyboard likes to add a space after a name or an email
    let name = name.trimmingCharacters(in: .whitespaces)
    let email = email.trimmingCharacters(in: .whitespaces)
    if isNew && name.isEmpty { return typing = .name }
    if email.isEmpty { return typing = .email }
    if password.isEmpty { return typing = .password(isShown: passwordShown) }

    wait {
      if isNew {
        try await account.signUp(name: name, email: email, password: password)
      } else {
        try await account.logIn(email: email, password: password)
      }
    }
  }

  // Google's or GitHub's own page comes up over the book
  private func open(_ provider: Provider) {
    if isSending { return }
    self.provider = provider
    wait { try await account.logIn(with: provider, show: sheet.show) }
  }

  // If it works, the table takes the place of the book
  private func wait(for work: @escaping () async throws -> Void) {
    typing = nil
    problem = ""
    isSending = true
    Task {
      do {
        try await work()
      } catch {
        problem = error.localizedDescription
        AccessibilityNotification.Announcement(problem).post()
      }
      isSending = false
      provider = nil
    }
  }
}
