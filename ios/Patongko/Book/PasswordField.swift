import SwiftUI

// The password, with "show" and "hide" next to it.
// It's two fields on top of each other, because swapping one for the other would close the keyboard.
struct PasswordField: View {
  @Environment(\.pixel) private var pixel
  @Binding var password: String
  @Binding var isShown: Bool
  let isNew: Bool // They choose one, instead of typing their old one
  let typing: FocusState<BookForm.Field?>.Binding

  private var isTyping: Bool { typing.wrappedValue == .password(isShown: isShown) }

  var body: some View {
    ZStack {
      SecureField("", text: $password)
        .focused(typing, equals: .password(isShown: false))
        .opacity(isShown ? 0 : 1)
      TextField("", text: $password)
        .focused(typing, equals: .password(isShown: true))
        .opacity(isShown ? 1 : 0)
    }
    // Never .newPassword: iOS would paint the box yellow and lay its own offer over half the page
    .textContentType(.password)
    .submitLabel(.go)
    .accessibilityLabel(isNew ? "Password, at least 8 characters" : "Password")
    .padding(.trailing, 170 * pixel)
    .modifier(InkBox(isTyping: isTyping))
    .onTapGesture { typing.wrappedValue = .password(isShown: isShown) }
    .onPhoto(x: 228, y: 2354, width: 1011, height: 159)

    Button(action: showOrHide) {
      Image(isShown ? .hide : .show)
        .resizable()
        .scaledToFit()
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .contentShape(Rectangle())
    }
    .buttonStyle(.plain)
    .accessibilityLabel(isShown ? "Hide password" : "Show password")
    .onPhoto(x: 1042, y: 2354, width: 196, height: 159)
  }

  private func showOrHide() {
    let wasTyping = isTyping
    isShown.toggle()
    if wasTyping { typing.wrappedValue = .password(isShown: isShown) }
  }
}
