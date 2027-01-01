import express from "express"
import { prisma } from "../lib/db.js"
import { authenticateToken } from "../middleware/auth.js"
import { limitAllLogins } from "../middleware/limitAllLogins/limitAllLogins.js"
import { limitLogins } from "../middleware/limitLogins/limitLogins.js"
import { limitResetEmails } from "../middleware/limitResetEmails/limitResetEmails.js"
import { limitEmails } from "../middleware/limitEmails/limitEmails.js"
import { limitSignUps } from "../middleware/limitSignUps/limitSignUps.js"
import { limitTakenEmails } from "../middleware/limitTakenEmails/limitTakenEmails.js"
import { startLogin } from "../middleware/startLogin/startLogin.js"
import { socialLogin } from "../middleware/socialLogin/socialLogin.js"
import { createAccount } from "../services/createAccount/createAccount.js"
import { checkLogin } from "../services/checkLogin/checkLogin.js"
import { openSession } from "../services/openSession/openSession.js"
import { renewSession } from "../services/renewSession/renewSession.js"
import { cancelSession } from "../services/cancelSession/cancelSession.js"
import { giveCode } from "../services/giveCode/giveCode.js"
import { swapCode } from "../services/swapCode/swapCode.js"
import { sendResetEmail } from "../services/sendResetEmail/sendResetEmail.js"
import { resetPassword } from "../services/resetPassword/resetPassword.js"
import { sendConfirmEmail } from "../services/sendConfirmEmail/sendConfirmEmail.js"
import { confirmEmail } from "../services/confirmEmail/confirmEmail.js"
import { changeName } from "../services/changeName/changeName.js"
import { deleteAccount } from "../services/deleteAccount/deleteAccount.js"
import { deleteCustomer } from "../services/deleteCustomer/deleteCustomer.js"
import { removeAudio } from "../services/s3.service.js"
import { stripe } from "../services/stripe.js"
import { resend } from "../services/email.service.js"
import { resetAlarm } from "../services/scheduler.service.js"
import { dailyCount } from "../utils/dailyCount/dailyCount.js"
import { inboxKey } from "../utils/inboxKey/inboxKey.js"
import { isEmail } from "../utils/isEmail/isEmail.js"
import { passwordProblem } from "../utils/passwordProblem/passwordProblem.js"
import { tidyName } from "../utils/tidyName/tidyName.js"
import { giveLogin } from "../utils/loginCookies/loginCookies.js"
import { inCookies, inMessage } from "../utils/tokenTravel/tokenTravel.js"
import { challengeIn, dropTicket } from "../utils/loginTicket/loginTicket.js"
import { wayBack } from "../utils/wayBack/wayBack.js"
import passport from "passport"

const router = express.Router()

const SITE_URL = process.env.CLIENT_URL || 'http://localhost:5173'

// What the site may know about someone. Never the password, not even its hash.
const whoTheyAre = ({ id, name, email, avatar, emailVerified }) => ({ id, name, email, avatar, emailVerified })

// Signing up sends a confirm email too, so both routes share one count
const limitConfirmEmails = limitEmails()

// Goes before the limits, because they count by address
const needsRealEmail = (req, res, next) => {
    if (isEmail(req.body?.email)) return next()
    res.status(400).json({ message: "Please check your email address." })
}

// The website and the app share these counts, or the app would be a way around them
const limitNewAccounts = [needsRealEmail, limitSignUps(), limitTakenEmails(), limitConfirmEmails]

const signUp = travel => async (req, res) => {
    try {
        const { email, password } = req.body

        if (!req.body.name || [email, password].some(field => !field || typeof field !== 'string')) {
            return res.status(400).json({ message: "All fields are required" })
        }

        const name = tidyName(req.body.name)
        if (!name) {
            return res.status(400).json({ message: "Your name needs 1 to 50 characters." })
        }

        const problem = passwordProblem(password)
        if (problem) return res.status(400).json({ message: problem })

        const existingUser = await prisma.user.findUnique({
            where: { email }
        })

        if (existingUser) {
            return res.status(409).json({ message: "This email already has an account." })
        }

        const user = await createAccount(prisma, { name, email, password })

        const tokens = await openSession(prisma, user.id)
        res.status(201).json({ user: whoTheyAre(user), ...travel.give(res, tokens) })

        // Doesn't hold up the sign-up. If it fails, they can ask for another link.
        sendConfirmEmail(resend, user).catch(error => console.error("Error sending confirm email:", error))

    } catch (error) {
        console.error("Error registering user:", error)
        res.status(500).json({ message: "Something went wrong. Please try again." })
    }
}

router.post('/register', limitNewAccounts, signUp(inCookies))
router.post('/app/register', limitNewAccounts, signUp(inMessage))

// The website and the app share these counts, or someone could guess passwords twice as fast
const limitPasswords = [limitAllLogins(), limitLogins()]

const logIn = travel => async (req, res) => {
    try {
        const { email, password } = req.body ?? {}

        if ([email, password].some(field => !field || typeof field !== 'string')) {
            return res.status(400).json({ message: "Enter your email and password" })
        }

        // One answer for both, so it doesn't tell whether that email has an account
        const user = await checkLogin(prisma, email, password)
        if (!user) {
            return res.status(401).json({ message: "Wrong email or password" })
        }

        const tokens = await openSession(prisma, user.id)
        res.json({ user: whoTheyAre(user), ...travel.give(res, tokens) })
    } catch (error) {
        console.error("Error logging in:", error)
        res.status(500).json({ message: "Something went wrong. Please try again." })
    }
}

router.post('/login', limitPasswords, logIn(inCookies))
router.post('/app/login', limitPasswords, logIn(inMessage))

// 5 reset emails a day for each account. Accounts that never confirmed their email share the 5 of their inbox,
// or someone could sign up as ann+1 and ann+2 and flood Ann.
const resetEmails = dailyCount(5)
const countedFor = user => user.emailVerified ? user.id : inboxKey(user.email)

router.post('/forgot-password', limitResetEmails(), async (req, res) => {
    const email = req.body?.email
    if (!email || typeof email !== 'string') {
        return res.status(400).json({ message: "Email is required" })
    }

    // Reply first, and always the same, so nobody can use this to find out who has an account
    res.json({ message: "If that email has an account, we've sent it a link." })

    try {
        const user = await prisma.user.findUnique({ where: { email } })
        if (!user || resetEmails.isFull(countedFor(user))) return
        resetEmails.add(countedFor(user))
        await sendResetEmail(resend, user)
    } catch (error) {
        console.error("Error sending reset email:", error)
    }
})

router.post('/reset-password', async (req, res) => {
    try {
        const { token, password } = req.body ?? {}

        if (typeof token !== 'string' || typeof password !== 'string') {
            return res.status(400).json({ message: "All fields are required" })
        }

        const problem = passwordProblem(password)
        if (problem) return res.status(400).json({ message: problem })

        if (!(await resetPassword(prisma, token, password))) {
            return res.status(400).json({ message: "This link has expired or was already used. Please ask for a new one." })
        }

        res.json({ message: "Password changed" })
    } catch (error) {
        console.error("Error resetting password:", error)
        res.status(500).json({ message: "That didn't work. Please try again in a few minutes." })
    }
})

router.post('/send-confirm-email', authenticateToken, limitConfirmEmails, async (req, res) => {
    if (req.user.emailVerified) {
        return res.json({ message: "Your email is already confirmed.", alreadyConfirmed: true })
    }

    // The stand-in address we give people whose GitHub doesn't share one
    if (req.user.email.endsWith('@github.local')) {
        return res.status(400).json({ message: "GitHub hides your email. Please sign up with Google instead." })
    }

    try {
        await sendConfirmEmail(resend, req.user)
        res.json({ message: "Sent. Please check your inbox." })
    } catch (error) {
        console.error("Error sending confirm email:", error)
        res.status(500).json({ message: "We couldn't send it. Please try again in a few minutes." })
    }
})

router.post('/confirm-email', authenticateToken, async (req, res) => {
    try {
        if (!(await confirmEmail(prisma, req.user, req.body?.token))) {
            return res.status(400).json({ message: "This link is too old, or it's for a different account than the one you're signed in to." })
        }

        // Their first episode may be waiting for this
        await resetAlarm()

        res.json({ message: "Email confirmed" })
    } catch (error) {
        console.error("Error confirming email:", error)
        res.status(500).json({ message: "That didn't work. Please try again in a few minutes." })
    }
})

// The access token ran out, so the refresh token gets them a new one. They're only logged out on a 401.
const refresh = travel => async (req, res) => {
    try {
        const tokens = await renewSession(prisma, travel.read(req))
        if (!tokens) return res.status(401).json({ message: "Please log in again" })

        res.json({ message: "Tokens refreshed", ...travel.give(res, tokens) })
    } catch (error) {
        console.error("Error refreshing token:", error)
        res.status(500).json({ message: "Internal server error in refresh token process" })
    }
}

router.post('/refresh', refresh(inCookies))
router.post('/app/refresh', refresh(inMessage))

// No login check here, so logging out still works after the access token has run out
const logOut = travel => async (req, res) => {
    try {
        await cancelSession(prisma, travel.read(req))
        travel.drop(res)
        res.json({ message: "Logged out successfully" })
    } catch (error) {
        console.error("Error logging out:", error)
        res.status(500).json({ message: "Internal server error in logout process" })
    }
}

router.post('/logout', logOut(inCookies))
router.post('/app/logout', logOut(inMessage))


router.get('/me', authenticateToken, async (req, res) => {
    res.json({ user: req.user })
})

router.patch('/me', authenticateToken, async (req, res) => {
    try {
        const user = await changeName(prisma, req.user.id, req.body?.name)
        if (!user) return res.status(400).json({ message: "Your name needs 1 to 50 characters." })

        res.json({ user })
    } catch (error) {
        console.error("Error changing name:", error)
        res.status(500).json({ message: "Internal server error" })
    }
})

router.delete('/me', authenticateToken, async (req, res) => {
    // They type their email first, so nobody does this by accident
    const typed = String(req.body?.email ?? '').trim().toLowerCase()
    if (typed !== req.user.email.toLowerCase()) {
        return res.status(400).json({ message: "That's not the email of this account." })
    }

    try {
        await deleteAccount(prisma, {
            deleteCustomer: customerId => deleteCustomer(stripe, customerId),
            deleteAudio: removeAudio
        }, req.user.id)
        res.json({ message: "Account deleted" })
    } catch (error) {
        console.error("Error deleting account:", error)
        res.status(500).json({ message: "We couldn't delete everything, so your account is still here. Please try again in a few minutes." })
    }
})


// After Google or GitHub: the website gets its login right here, in cookies. The app only gets a code,
// because this answer goes to the browser that showed Google's page, and that's not the app.
async function bringBack(req, res) {
    const way = wayBack(req.query.state, SITE_URL)
    const challenge = challengeIn(req.query.state)
    try {
        const code = challenge && await giveCode(prisma, req.user.id, challenge)
        if (!code) giveLogin(res, await openSession(prisma, req.user.id))
        dropTicket(res)
        res.redirect(code ? `${way}?code=${code}` : `${way}?success=true`)
    } catch (error) {
        console.error("Error finishing a Google or GitHub login:", error)
        res.redirect(`${way}?error=failed`)
    }
}

router.get('/google', startLogin(passport, 'google', ['profile', 'email']))
router.get('/google/callback', socialLogin(passport, 'google', SITE_URL), bringBack)

router.get('/github', startLogin(passport, 'github', ['user:email']))
router.get('/github/callback', socialLogin(passport, 'github', SITE_URL), bringBack)

// The app swaps its code for the login
router.post('/app/swap-code', async (req, res) => {
    try {
        const tokens = await swapCode(prisma, req.body?.code, req.body?.secret)
        if (!tokens) return res.status(401).json({ message: "We couldn't log you in. Please try again." })

        res.json(inMessage.give(res, tokens))
    } catch (error) {
        console.error("Error swapping a login code:", error)
        res.status(500).json({ message: "Something went wrong. Please try again." })
    }
})

export default router
