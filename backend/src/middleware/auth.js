import { readAccessToken } from "../utils/loginCookies/loginCookies.js";
import { findLogin } from "../services/findLogin/findLogin.js";
import { prisma } from "../lib/db.js";

// Only lets someone through who is logged in. On a 401 the site gets new tokens and tries again by itself.
export const authenticateToken = async (req, res, next) => {
    const user = await findLogin(prisma, readAccessToken(req))
    if (!user) return res.status(401).json({ message: "Please log in again" })

    req.user = user
    next()
}
