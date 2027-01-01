import { bearerToken } from "../utils/bearerToken/bearerToken.js";
import { readAccessToken } from "../utils/loginCookies/loginCookies.js";
import { findLogin } from "../services/findLogin/findLogin.js";
import { prisma } from "../lib/db.js";

// Only lets someone through who is logged in. The site brings its token in a cookie, the phone app in a header.
// On a 401 they get new tokens and try again by themselves.
export const authenticateToken = async (req, res, next) => {
    const appToken = bearerToken(req)
    const user = await findLogin(prisma, appToken ?? readAccessToken(req))
    if (!user) return res.status(401).json({ message: "Please log in again" })

    req.user = user
    req.isFromApp = Boolean(appToken) // Apple doesn't let an app point to a plan that's sold somewhere else
    next()
}
