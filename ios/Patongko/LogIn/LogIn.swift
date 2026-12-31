import SwiftUI

// The login page: the account book of the cat อาม่า. The boxes and words are in the photo, the rest lies on top.
struct LogIn: View {
  enum Field: Hashable { case email, password(isShown: Bool) }

  let logIn: (_ email: String, _ password: String) async throws -> Void

  @State private var email = ""
  @State private var password = ""
  @State private var passwordShown = false
  @State private var isSending = false
  @State private var problem = ""
  @State private var keyboardTop = CGFloat.infinity
  @FocusState private var typing: Field?

  var body: some View {
    GeometryReader { screen in
      let page = BookPage(screen: screen.size, keyboardTop: keyboardTop)

      ZStack {
        Image(.book)
          .resizable()
          .onTapGesture { typing = nil }
          .accessibilityHidden(true)
        EmailField(email: $email, typing: $typing)
          .onSubmit { typing = .password(isShown: passwordShown) }
        PasswordField(password: $password, isShown: $passwordShown, typing: $typing)
          .onSubmit(send)
        Seal(isSending: isSending, press: send)
        ProblemNote(text: problem)
      }
      .environment(\.pixel, page.pixel)
      .frame(width: page.size.width, height: page.size.height)
      .offset(y: page.top)
    }
    .background(Color(red: 0.11, green: 0.07, blue: 0.05))
    .ignoresSafeArea()
    .preferredColorScheme(.light)
    .onKeyboardMove { top in
      withAnimation(.smooth(duration: 0.35)) { keyboardTop = top }
    }
  }

  private func send() {
    if isSending { return }
    // The keyboard likes to add a space after an email
    let email = email.trimmingCharacters(in: .whitespaces)
    if email.isEmpty { return typing = .email }
    if password.isEmpty { return typing = .password(isShown: passwordShown) }

    typing = nil
    problem = ""
    isSending = true
    Task {
      do {
        try await logIn(email, password)
      } catch {
        problem = error.localizedDescription
        AccessibilityNotification.Announcement(problem).post()
      }
      isSending = false
    }
  }
}
