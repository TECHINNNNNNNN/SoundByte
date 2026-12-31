import SwiftUI

// The login page: the account book of the cat อาม่า. The boxes and words are in the photo, the rest lies on top.
struct LogIn: View {
  enum Field: Hashable { case email, password(isShown: Bool) }

  let done: () -> Void

  @State private var email = ""
  @State private var password = ""
  @State private var passwordShown = false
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
          .onSubmit(logIn)
        Seal(press: logIn)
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

  // It doesn't ask the server yet, so any email and password will do
  private func logIn() {
    if email.isEmpty {
      typing = .email
    } else if password.isEmpty {
      typing = .password(isShown: passwordShown)
    } else {
      typing = nil
      done()
    }
  }
}
