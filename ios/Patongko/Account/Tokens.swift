// The proof that you're logged in. The access token goes along with every question and works for 15 minutes.
// The refresh token only gets the next pair, and works for 7 days.
struct Tokens: Codable, Equatable {
  let accessToken: String
  let refreshToken: String
}
