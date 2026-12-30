import { useState, useEffect } from "react";
import { AuthContext } from './AuthContext'
import api, { type User, type AuthResponse, type UserResponse, type AxiosError } from '../services/api'
import { API_URL } from '../config/api'
import { tokenManager } from '../services/tokenManager'
import { askAgain } from '../utils/askAgain/askAgain'

// Without tokens there's nobody to check, unless the API is on this same address and cookies can log them in
const mayBeLoggedIn = () => {
    const { origin } = window.location
    return tokenManager.hasTokens() || new URL(API_URL, origin).origin === origin
}

// Keeps track of who is logged in. Pages read it with useAuth.
export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
    const [user, setUser] = useState<User | null>(null)
    const [isLoading, setIsLoading] = useState(mayBeLoggedIn)
    const [isAuthenticated, setIsAuthenticated] = useState(false)

    const checkAuth = async () => {
        try {
            // When the login is really over, the tokens are gone after the first time
            const response = await askAgain(() => api.get<UserResponse>("/auth/me"), tokenManager.hasTokens)
            setUser(response.data.user)
            setIsAuthenticated(true)
            return true
        } catch {
            setUser(null)
            setIsAuthenticated(false)
            return false
        }
    }

    useEffect(() => {
        if (mayBeLoggedIn()) checkAuth().then(() => setIsLoading(false))
    }, [])

    // Follow what happens in other tabs: a logout there is a logout here too
    useEffect(() => tokenManager.onOtherTabChange(async () => {
        if (isLoading) return // Still checking the login itself

        if (!tokenManager.hasTokens()) {
            setUser(null)
            setIsAuthenticated(false)
            return
        }

        try {
            const { data } = await api.get<UserResponse>("/auth/me")
            // Someone else signed in, so don't leave the last person's page open
            if (data.user.id !== user?.id) window.location.reload()
        } catch (error) {
            console.error('Could not check the login from another tab:', error)
        }
    }), [user?.id, isLoading])

    const signIn = ({ user, accessToken, refreshToken }: AuthResponse) => {
        tokenManager.setTokens(accessToken, refreshToken)
        setUser(user)
        setIsAuthenticated(true)
    }

    const login = async (email: string, password: string) => {
        try {
            const { data } = await api.post<AuthResponse>("/auth/login", { email, password })
            signIn(data)
            return { success: true }
        } catch (error) {
            return { success: false, error: (error as AxiosError).response?.data?.message || "Login failed" }
        }
    }

    const register = async (name: string, email: string, password: string) => {
        try {
            const { data } = await api.post<AuthResponse>('/auth/register', { name, email, password })
            signIn(data)
            return { success: true }
        } catch (error) {
            return { success: false, error: (error as AxiosError).response?.data?.message }
        }
    }

    const changeName = async (name: string) => {
        try {
            const { data } = await api.patch<UserResponse>("/auth/me", { name })
            setUser(data.user)
            return { success: true }
        } catch (error) {
            return { success: false, error: (error as AxiosError).response?.data?.message }
        }
    }

    const logout = async () => {
        try {
            await api.post("/auth/logout", { refreshToken: tokenManager.getRefreshToken() })
        } catch {
            // They still get logged out here when the server can't be reached
        } finally {
            tokenManager.clearTokens()
            setIsAuthenticated(false)
            setUser(null)
        }
    }

    const value = {
        user,
        isLoading,
        isAuthenticated,
        login,
        register,
        changeName,
        logout,
        checkAuth,
    }

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}