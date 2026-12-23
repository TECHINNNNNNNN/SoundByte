// The key that signs unsubscribe links. It's not the login key, so a link can't be used to log in.
export function unsubscribeSecret() {
  return `${process.env.JWT_SECRET}:unsubscribe`
}
