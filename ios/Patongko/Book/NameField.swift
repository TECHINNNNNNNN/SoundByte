import SwiftUI

struct NameField: View {
  @Binding var name: String
  let typing: FocusState<BookForm.Field?>.Binding

  var body: some View {
    TextField("", text: $name)
      .focused(typing, equals: .name)
      .textContentType(.name)
      .textInputAutocapitalization(.words)
      .submitLabel(.next)
      .accessibilityLabel("Name")
      .modifier(InkBox(isTyping: typing.wrappedValue == .name))
      .onTapGesture { typing.wrappedValue = .name }
      .onPhoto(x: 228, y: 1811, width: 1011, height: 156)
  }
}
