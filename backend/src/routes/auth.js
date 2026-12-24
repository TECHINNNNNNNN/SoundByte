import express from "express"
import { prisma } from "../lib/db.js"
import { comparePassword } from "../utils/password.js"
import { generateToken } from "../utils/jwt.js"
import { authenticateToken } from "../middleware/auth.js"
import { limitLogins } from "../middleware/limitLogins/limitLogins.js"
import { limitResetEmails } from "../middleware/limitResetEmails/limitResetEmails.js"
import { limitEmails } from "../middleware/limitEmails/limitEmails.js"
import { limitSignUps } from "../middleware/limitSignUps/limitSignUps.js"
import { createAccount } from "../services/createAccount/createAccount.js"
import { cancelSessions } from "../services/cancelSessions/cancelSessions.js"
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
import { verifyToken } from "../utils/jwt.js"
import { tidyName } from "../utils/tidyName/tidyName.js"
import passport from "passport"

const router = express.Router()

// Signing up sends a confirm email too, so both routes share one count
const limitConfirmEmails = limitEmails()

router.post('/register', limitSignUps(), limitConfirmEmails, async (req, res) => {
    try {
        const { email, password } = req.body

        if (!req.body.name || [email, password].some(field => !field || typeof field !== 'string')) {
            return res.status(400).json({ message: "All fields are required" })
        }

        const name = tidyName(req.body.name)
        if (!name) {
            return res.status(400).json({ message: "Your name needs 1 to 50 characters." })
        }

        if (password.length < 8) {
            return res.status(400).json({ message: "Password must be at least 8 characters long" })
        }

        const existingUser = await prisma.user.findUnique({
            where: { email }
        })

        if (existingUser) {
            return res.status(400).json({ message: "User already exists" })
        }

        const user = await createAccount(prisma, { name, email, password })

        const { accessToken, refreshToken } = generateToken(user.id)

        await prisma.session.create({
            data: {
                sessionToken: refreshToken,
                userId: user.id,
                expires: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) // 7 days
            }
        })

        // Store both tokens in cookies
        res.cookie("refreshToken", refreshToken, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
            maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
        })

        res.cookie("accessToken", accessToken, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
            maxAge: 15 * 60 * 1000 // 15 minutes
        })

        res.status(201).json({
            message: "User registered successfully",
            user: {
                id: user.id,
                name: user.name,
                email: user.email,
                avatar: user.avatar,
                emailVerified: user.emailVerified,
            },
            accessToken: accessToken,
            refreshToken: refreshToken
        })

        // Doesn't hold up the sign-up. If it fails, they can ask for another link.
        sendConfirmEmail(resend, user).catch(error => console.error("Error sending confirm email:", error))

    } catch (error) {
        console.error("Error registering user:", error)
        res.status(500).json({ message: "Internal server error" })
    }
})


router.post('/login', limitLogins(), async (req, res) => {
    try {
        const { email, password } = req.body

        if (!email || !password) {
            return res.status(400).json({ message: "All fields are required to login both email and password" })
        }

        const user = await prisma.user.findUnique({
            where: { email }
        })

        if (!user || !user.password) {
            return res.status(401).json({ message: "Invalid credentials in login process" })
        }

        const isPasswordValid = await comparePassword(password, user.password)

        if (!isPasswordValid) {
            return res.status(401).json({ message: "Invalid password while logging in" })
        }

        const { accessToken, refreshToken } = generateToken(user.id)

        await prisma.session.create({
            data: {
                sessionToken: refreshToken,
                userId: user.id,
                expires: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) // 7 days
            }
        })

        // Store both tokens in cookies
        res.cookie("refreshToken", refreshToken, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
            maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
        })

        res.cookie("accessToken", accessToken, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
            maxAge: 15 * 60 * 1000 // 15 minutes
        })

        res.status(200).json({
            message: "Login successful",
            user: {
                id: user.id,
                name: user.name,
                email: user.email,
                avatar: user.avatar,
                emailVerified: user.emailVerified,
            },
            accessToken: accessToken,
            refreshToken: refreshToken
        })
    } catch (error) {
        console.error("Error logging in:", error)
        res.status(500).json({ message: "Internal server error in login process" })
    }
})

router.post('/forgot-password', limitResetEmails(), limitEmails(), async (req, res) => {
    const email = req.body?.email
    if (!email || typeof email !== 'string') {
        return res.status(400).json({ message: "Email is required" })
    }

    // Reply first, and always the same, so nobody can use this to find out who has an account
    res.json({ message: "If that email has an account, we've sent it a link." })

    try {
        const user = await prisma.user.findUnique({ where: { email } })
        if (user) await sendResetEmail(resend, user)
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

        if (password.length < 8) {
            return res.status(400).json({ message: "Password must be at least 8 characters long" })
        }

        if (!(await resetPassword(prisma, token, password))) {
            return res.status(400).json({ message: "This link has expired or was already used. Please ask for a new one." })
        }

        // The link also proved the email is theirs, so an episode may be waiting
        resetAlarm()

        res.json({ message: "Password changed" })
    } catch (error) {
        console.error("Error resetting password:", error)
        res.status(500).json({ message: "Internal server error" })
    }
})

router.post('/send-confirm-email', authenticateToken, limitConfirmEmails, async (req, res) => {
    if (req.user.emailVerified) {
        return res.json({ message: "Your email is already confirmed.", alreadyConfirmed: true })
    }

    // The stand-in address we give people whose GitHub doesn't share one
    if (req.user.email.endsWith('@github.local')) {
        return res.status(400).json({ message: "GitHub didn't share your email with us. Please sign up with Google or an email address instead." })
    }

    try {
        await sendConfirmEmail(resend, req.user)
        res.json({ message: "Sent. Please check your inbox." })
    } catch (error) {
        console.error("Error sending confirm email:", error)
        res.status(500).json({ message: "We couldn't send the email. Please try again in a few minutes." })
    }
})

router.post('/confirm-email', authenticateToken, async (req, res) => {
    try {
        if (!(await confirmEmail(prisma, req.user, req.body?.token))) {
            return res.status(400).json({ message: "This link is too old, or it's for a different account than the one you're signed in to." })
        }

        // Their first episode may be waiting for this
        resetAlarm()

        res.json({ message: "Email confirmed" })
    } catch (error) {
        console.error("Error confirming email:", error)
        res.status(500).json({ message: "Internal server error" })
    }
})

router.post('/refresh', async (req, res) => {
    try {
        // Check for refresh token in cookie or Authorization header
        let refreshToken = req.cookies.refreshToken
        
        // If no cookie, check Authorization header
        if (!refreshToken) {
            const authHeader = req.headers['authorization']
            refreshToken = authHeader && authHeader.split(' ')[1]
        }

        if (!refreshToken) {
            return res.status(401).json({ message: "Refresh token is required" })
        }

        // Verify the refresh token is valid JWT
        try {
            verifyToken(refreshToken)
        } catch (error) {
            return res.status(401).json({ message: "Invalid refresh token format" })
        }

        // check if refresh token is valid in database
        const session = await prisma.session.findUnique({
            where: {
                sessionToken: refreshToken
            },
            include: { user: true }
        })

        if (!session || session.expires < new Date()) {
            return res.status(401).json({ message: "Invalid or expired refresh token" })
        }

        const { accessToken, refreshToken: newRefreshToken } = generateToken(session.user.id)

        // Delete old session and create new one (token rotation)
        await prisma.$transaction([
            // Delete the old session
            prisma.session.delete({
                where: { id: session.id }
            }),
            // Create new session with new refresh token
            prisma.session.create({
                data: {
                    sessionToken: newRefreshToken,
                    userId: session.user.id,
                    expires: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) // 7 days
                }
            })
        ])

        // Store both new tokens in cookies
        res.cookie("refreshToken", newRefreshToken, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
            maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
        })

        res.cookie("accessToken", accessToken, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
            maxAge: 15 * 60 * 1000 // 15 minutes
        })

        res.status(200).json({
            message: "Tokens refreshed successfully",
            accessToken: accessToken,
            refreshToken: newRefreshToken
        })
    } catch (error) {
        console.error("Error refreshing token:", error)
        res.status(500).json({ message: "Internal server error in refresh token process" })
    }
})

// No login check here, so logging out still works after the access token has run out
router.post('/logout', async (req, res) => {
    try {
        // Safari and others can block our cookie, so the site sends the token as well
        await cancelSessions(prisma, [req.body?.refreshToken, req.cookies.refreshToken])

        const cookieOptions = {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
        }
        res.clearCookie("refreshToken", cookieOptions)
        res.clearCookie("accessToken", cookieOptions)

        res.json({ message: "Logged out successfully" })

    } catch (error) {
        console.error("Error logging out:", error)
        res.status(500).json({ message: "Internal server error in logout process" })
    }
})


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


router.get('/google', passport.authenticate("google", { scope: ["profile", "email"] }))

router.get('/google/callback',
    passport.authenticate('google', { session: false }),
    async (req, res) => {
        try {
            // Signing in may have just confirmed their email, so an episode may be waiting
            resetAlarm()

            const { accessToken, refreshToken } = generateToken(req.user.id)
            // store refresh token in database
            await prisma.session.create({
                data: {
                    sessionToken: refreshToken,
                    userId: req.user.id,
                    expires: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) // 7 days
                }
            })

            // Set both tokens as cookies
            res.cookie("refreshToken", refreshToken, {
                httpOnly: true,
                secure: process.env.NODE_ENV === "production",
                sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
                maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
            })

            res.cookie("accessToken", accessToken, {
                httpOnly: true,
                secure: process.env.NODE_ENV === "production",
                sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
                maxAge: 15 * 60 * 1000 // 15 minutes
            })

            // Redirect with temporary auth code
            const clientUrl = process.env.NODE_ENV === 'production' 
                ? process.env.CLIENT_URL 
                : (process.env.CLIENT_URL || 'http://localhost:5173');
            // Create temporary auth code
            const authCode = Buffer.from(`${req.user.id}:${Date.now()}:${Math.random()}`).toString('base64');
            
            // Store in database instead of memory
            await prisma.authCode.create({
                data: {
                    code: authCode,
                    userId: req.user.id,
                    accessToken: accessToken,
                    refreshToken: refreshToken,
                    expires: new Date(Date.now() + 300000) // 5 minutes
                }
            });
            
            console.log('OAuth: Created auth code for exchange');
            res.redirect(`${clientUrl}/auth/callback?success=true&code=${encodeURIComponent(authCode)}`)

        } catch (error) {
            console.error("Error in Google login callback:", error)
            res.status(500).json({ message: "Internal server error in Google login process" })
        }
    }
)

router.get('/github', passport.authenticate("github", { scope: ["user:email"] }))

router.get('/github/callback',
    passport.authenticate('github', { session: false }),
    async (req, res) => {
        try {
            // Signing in may have just confirmed their email, so an episode may be waiting
            resetAlarm()

            const { accessToken, refreshToken } = generateToken(req.user.id)
            // store refresh token in database
            await prisma.session.create({
                data: {
                    sessionToken: refreshToken,
                    userId: req.user.id,
                    expires: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) // 7 days
                }
            })

            // Set both tokens as cookies
            res.cookie("refreshToken", refreshToken, {
                httpOnly: true,
                secure: process.env.NODE_ENV === "production",
                sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
                maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
            })

            res.cookie("accessToken", accessToken, {
                httpOnly: true,
                secure: process.env.NODE_ENV === "production",
                sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
                maxAge: 15 * 60 * 1000 // 15 minutes
            })

            // Redirect with temporary auth code
            const clientUrl = process.env.NODE_ENV === 'production' 
                ? process.env.CLIENT_URL 
                : (process.env.CLIENT_URL || 'http://localhost:5173');
            // Create temporary auth code
            const authCode = Buffer.from(`${req.user.id}:${Date.now()}:${Math.random()}`).toString('base64');
            
            // Store in database instead of memory
            await prisma.authCode.create({
                data: {
                    code: authCode,
                    userId: req.user.id,
                    accessToken: accessToken,
                    refreshToken: refreshToken,
                    expires: new Date(Date.now() + 300000) // 5 minutes
                }
            });
            
            console.log('OAuth: Created auth code for exchange');
            res.redirect(`${clientUrl}/auth/callback?success=true&code=${encodeURIComponent(authCode)}`)

        } catch (error) {
            console.error("Error in Github login callback:", error)
            res.status(500).json({ message: "Internal server error in Github login process" })
        }
    }
)

// Exchange auth code for tokens (for OAuth flow)
router.post('/exchange', async (req, res) => {
    try {
        const { code } = req.body;
        
        console.log('Exchange: Attempting to exchange auth code');
        
        if (!code) {
            console.log('Exchange: No auth code provided');
            return res.status(400).json({ message: "Auth code is required" });
        }
        
        // Clean up expired codes from database
        await prisma.authCode.deleteMany({
            where: {
                expires: {
                    lt: new Date()
                }
            }
        });
        console.log('Exchange: Cleaned up expired auth codes');
        
        // Get auth code from database
        const authCodeRecord = await prisma.authCode.findUnique({
            where: {
                code: code
            }
        });
        
        if (!authCodeRecord) {
            console.log('Exchange: Auth code not found or expired', {
                providedCode: code.substring(0, 20) + '...'
            });
            return res.status(401).json({ message: "Invalid or expired auth code" });
        }
        
        // Check if code is expired
        if (authCodeRecord.expires < new Date()) {
            console.log('Exchange: Auth code expired');
            // Delete expired code
            await prisma.authCode.delete({
                where: { id: authCodeRecord.id }
            });
            return res.status(401).json({ message: "Auth code expired" });
        }
        
        // Delete the auth code after successful retrieval (one-time use)
        await prisma.authCode.delete({
            where: { id: authCodeRecord.id }
        });
        
        console.log('Exchange: Successfully exchanged auth code for tokens');
        
        // Return tokens
        res.json({
            accessToken: authCodeRecord.accessToken,
            refreshToken: authCodeRecord.refreshToken
        });
        
    } catch (error) {
        console.error("Error exchanging auth code:", error);
        res.status(500).json({ message: "Internal server error" });
    }
});

export default router