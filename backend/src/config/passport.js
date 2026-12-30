import passport from "passport";
import { Strategy as GoogleStrategy } from "passport-google-oauth20";
import { Strategy as GithubStrategy } from "passport-github2";
import { prisma } from "../lib/db.js";
import { confirmedEmail } from "../utils/confirmedEmail/confirmedEmail.js";
import { isDevelopment } from "../utils/isDevelopment/isDevelopment.js";
import { claimAccount } from "../services/claimAccount/claimAccount.js";

// Google and GitHub also give us tokens to read more of someone's account. We don't need them, so we don't keep them.

passport.use(new GoogleStrategy({
    clientID: process.env.GOOGLE_CLIENT_ID,
    clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    callbackURL: isDevelopment()
        ? "/api/auth/google/callback"
        : `${process.env.BACKEND_URL}/api/auth/google/callback`
}, async (_accessToken, _refreshToken, profile, done) => {
    try {
        // check if user already exists in this Google account Id
        const account = await prisma.account.findUnique({
            where: {
                provider_providerAccountId: {
                    provider: "google",
                    providerAccountId: profile.id
                }
            },
            include: {
                user: true
            }
        })

        if (account) {
            // user already exists
            return done(null, account.user)
        }

        // check if user already exists in this email
        const email = confirmedEmail(profile);
        if (!email) {
            return done(new Error("Email not found"), null)
        }

        // check if user already exists in this email
        let user = await prisma.user.findUnique({
            where: {
                email: email
            }
        })

        if (!user) {
            // create new user
            user = await prisma.user.create({
                data: {
                    email: email,
                    name: profile.displayName,
                    avatar: profile.photos?.[0]?.value,
                    provider: "google",
                    emailVerified: true,
                }
            })

            await prisma.account.create({
                data: {
                    userId: user.id,
                    type: "oauth",
                    provider: "google",
                    providerAccountId: profile.id,
                }
            });

        }

        return done(null, await claimAccount(prisma, user));

    } catch (error) {
        console.error("Error in Google OAuth strategy:", error)
        return done(error, null)
    }
}
))

// Github Oauth Strategy
passport.use(new GithubStrategy({
    clientID: process.env.GITHUB_CLIENT_ID,
    clientSecret: process.env.GITHUB_CLIENT_SECRET,
    callbackURL: isDevelopment()
        ? "/api/auth/github/callback"
        : `${process.env.BACKEND_URL}/api/auth/github/callback`,
    // Both are needed to see whether GitHub confirmed the email
    scope: ["user:email"],
    allRawEmails: true
}, async (_accessToken, _refreshToken, profile, done) => {
    try {
        // check if user already exists in this Github account id
        let account = await prisma.account.findUnique({
            where: {
                provider_providerAccountId: {
                    provider: "github",
                    providerAccountId: profile.id
                }
            },
            include: {
                user: true
            }
        })

        const email = confirmedEmail(profile);

        if (account) {
            // user already exists
            const sameEmail = account.user.email === email
            return done(null, sameEmail ? await claimAccount(prisma, account.user) : account.user)
        }

        // check if user already exists in this email
        let user = null;

        if (email) {
            user = await prisma.user.findUnique({
                where: {
                    email: email
                }
            })
            if (user) user = await claimAccount(prisma, user)
        }

        if (!user) {
            // create new user
            user = await prisma.user.create({
                data: {
                    email: email || `${profile.username}@github.local`,
                    name: profile.displayName || profile.username,
                    avatar: profile.photos?.[0]?.value,
                    provider: "github",
                    emailVerified: !!email
                }
            })
        }

        // create account link
        await prisma.account.create({
            data: {
                userId: user.id,
                type: "oauth",
                provider: "github",
                providerAccountId: profile.id,
            }
        })

        return done(null, user);

    } catch (error) {
        console.error("Error in Github OAuth strategy:", error)
        return done(error, null)
    }
}
))
