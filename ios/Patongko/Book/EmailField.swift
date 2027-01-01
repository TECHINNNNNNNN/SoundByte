import SwiftUI

struct EmailField: View {
  @Binding var email: String
  let typing: FocusState<BookForm.Field?>.Binding

  var body: some View {
    TextField("", text: $email)
      .focused(typing, equals: .email)
      .keyboardType(.emailAddress)
      .textContentType(.username)
      .submitLabel(.next)
      .accessibilityLabel("Email")
      .modifier(InkBox(isTyping: typing.wrappedValue == .email))
      .onTapGesture { typing.wrappedValue = .email }
      .onPhoto(x: 228, y: 2080, width: 1011, height: 157)
  }
}
