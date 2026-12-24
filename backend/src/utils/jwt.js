import { randomUUID } from "node:crypto"
import jwt from "jsonwebtoken"

// The random id keeps two logins in the same second apart
export const generateToken = (userId) => {
    const accessToken = jwt.sign(
        { userId },
        process.env.JWT_SECRET,
        { expiresIn: "15m", jwtid: randomUUID() }
    )

    const refreshToken = jwt.sign(
        { userId },
        process.env.JWT_SECRET,
        { expiresIn: "7d", jwtid: randomUUID() }
    )

    return { accessToken, refreshToken }
}

export const verifyToken = (token) => {
    return jwt.verify(token, process.env.JWT_SECRET)
}
