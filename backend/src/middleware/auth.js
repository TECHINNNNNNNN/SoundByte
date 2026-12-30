import { verifyToken } from "../utils/jwt.js";
import { isAccessToken } from "../utils/isAccessToken/isAccessToken.js";
import { readAccessToken } from "../utils/loginCookies/loginCookies.js";
import { prisma } from "../lib/db.js";

export const authenticateToken = async (req, res, next) => {
    const token = readAccessToken(req)

    if (!token) {
        return res.status(401).json({ message: "Access Token is required" })
    }

    try {
        const decoded = verifyToken(token)
        if (!isAccessToken(decoded)) {
            return res.status(401).json({ message: "Invalid token" })
        }

        const user = await prisma.user.findUnique({
            where: { id: decoded.userId },
            select: { id: true, email: true, name: true, avatar: true, emailVerified: true }
        })

        if (!user) {
            return res.status(401).json({ message: "Invalid token" })
        }

        req.user = user
        next()
    } catch (error) {
        // 401, so the web app refreshes the token and retries instead of logging the user out
        return res.status(401).json({ message: "Invalid token or expired" })
    }
}
