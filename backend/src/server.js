import express from "express"
import cors from "cors"
import dotenv from "dotenv"
import passport from "passport"
import { rateLimit } from "express-rate-limit"
import authRoutes from "./routes/auth.js"
import "./config/passport.js"
import cookieParser from "cookie-parser"
import conversationRoutes from "./routes/conversations.js"
import aiRoutes from "./routes/ai.routes.js"
import digestRoutes from "./routes/digests.js"
import paymentRoutes from "./routes/payments.js"
import webhookRoutes from "./routes/webhooks.js"
import { redis, tell } from "./lib/redis.js"
import { busy, inProgress } from "./lib/shared.js"
import { safetyHeaders } from "./middleware/safetyHeaders/safetyHeaders.js"
import { sharedCounts } from "./middleware/sharedCounts/sharedCounts.js"
import { isAllowedOrigin } from "./utils/isAllowedOrigin/isAllowedOrigin.js"
import { isDevelopment } from "./utils/isDevelopment/isDevelopment.js"
import { secretProblem } from "./utils/secretProblem/secretProblem.js"
import { visitorKey } from "./utils/visitorKey/visitorKey.js"

dotenv.config()

// With a weak secret anyone could make their own login, so the live server doesn't even start
const problem = secretProblem(process.env.JWT_SECRET)
if (problem) {
    console.error(`🚨 ${problem}`)
    if (!isDevelopment()) process.exit(1)
}

// Catch unhandled errors
process.on('unhandledRejection', (reason, promise) => {
  console.error('🚨 Unhandled Rejection at:', promise, 'reason:', reason);
});

process.on('uncaughtException', (error) => {
  console.error('🚨 Uncaught Exception:', error);
  // Do not exit; keep server alive during development for visibility
});

const app = express()
const PORT = process.env.PORT || 3000

if (!isDevelopment()) {
    app.set('trust proxy', 1);
}

// Nobody needs to know which software answers
app.disable('x-powered-by')
app.use(safetyHeaders)

// Very early health check (before any middleware)
app.get('/health', (_req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() })
})

// Simple request logger in development to verify requests reach Express
if (isDevelopment()) {
    app.use((req, _res, next) => {
        if (req.path !== '/health') {
            console.log(`[REQ] ${req.method} ${req.originalUrl}`)
        }
        next()
    })
}

// No limit while developing
if (!isDevelopment()) {
    const limiter = rateLimit({
        ...sharedCounts(redis, 'everything'),
        windowMs: 15 * 60 * 1000,
        max: Number(process.env.RATE_LIMIT_MAX || 2000),
        keyGenerator: visitorKey,
        message: "Too many requests, please try again later.",
        standardHeaders: true,
        legacyHeaders: false,
        skip: (req) => req.method === 'OPTIONS' || req.path === '/health',
    })
    app.use(limiter)
}

// CORS: relax in development to eliminate preflight issues
if (isDevelopment()) {
    app.use(cors({ origin: true, credentials: true }))
} else {
    const siteUrls = [process.env.CLIENT_URL, process.env.FRONTEND_URL].filter(Boolean)

    // CORS only hides the reply from other sites, the request would still run. So stop it here.
    app.use((req, res, next) => {
        if (isAllowedOrigin(req.headers.origin, siteUrls)) return next()
        console.warn(`Blocked origin: ${req.headers.origin}`)
        res.status(403).json({ message: "Origin not allowed" })
    })
    app.use(cors({
        origin: (origin, callback) => callback(null, isAllowedOrigin(origin, siteUrls)),
        credentials: true,
    }))
}

// webhooks need raw body
app.use("/api/webhooks", webhookRoutes)

app.use(express.json())
app.use(express.urlencoded({ extended: true }))

app.use(cookieParser())

app.use(passport.initialize())

app.use("/api/auth", authRoutes)
app.use("/api/conversations", conversationRoutes)
app.use("/api/ai", aiRoutes)
app.use("/api/digests", digestRoutes)
app.use("/api/payments", paymentRoutes)


app.use((err, _req, res, _next) => {
    console.error("Error:", err)
    res.status(500).json({ message: "The Patongko API is currently experiencing issues. Please try again later." })
})

app.use((_req, res) => {
    res.status(404).json({ message: "Route not found" })
})

import { startScheduler } from './services/scheduler.service.js'
import { handBackEpisodes } from './services/digest.service.js'
import { giveBackAll } from './services/tokenUsage.js'

// Start the server (and keep a reference to prevent accidental GC)
const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`🚀 Patongko API running on port ${PORT}`);
    console.log(`📱 Frontend URL: ${process.env.CLIENT_URL || 'http://localhost:5173'}`);
    console.log(`🏥 Health check: http://localhost:${PORT}/health`);
    
    // Start the digest scheduler
    startScheduler()
})

// Sent when an update replaces this server. A crash never gets here.
process.once('SIGTERM', async () => {
    const count = await handBackEpisodes()
    await Promise.all([giveBackAll(), inProgress.finishAll(), busy.removeAll()])
    await tell('shows') // So another server makes them now, and not when its alarm rings by itself
    console.log(`Told to stop, handed back ${count} unfinished episodes`)
    process.exit(0)
})

// Keep process alive
process.stdin.resume()