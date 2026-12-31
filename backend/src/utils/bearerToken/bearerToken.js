// The phone app has no cookies. It sends its access token in a header: "Authorization: Bearer <token>"
export const bearerToken = req => req.headers.authorization?.match(/^Bearer (\S+)$/i)?.[1]
