import { createContext, useContext, useState, useEffect } from "react";
import api, { type User, type AuthResponse, type UserResponse, type AxiosError } from '../services/api'
import { API_URL } from '../config/api'
import { tokenManager } from '../services/tokenManager'

interface AuthContextType {
    user: User | null;
    isLoading: boolean;
    isAuthenticated: boolean;
    login: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
    register: (name: string, email: string, password: string) => Promise<{ success: boolean; error?: string }>;
    changeName: (name: string) => Promise<{ success: boolean; error?: string }>;
    logout: () => Promise<void>;
    checkAuth: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null)

export const useAuth = () => {
    const context = useContext(AuthContext)
    if (!context) {
        throw new Error("useAuth must be used within an AuthProvider")
    }
    return context
}

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
    const [user, setUser] = useState<User | null>(null)
    const [isLoading, setIsLoading] = useState(true)
    const [isAuthenticated, setIsAuthenticated] = useState(false)

    const checkAuth = async () => {
        try {
            const response = await api.get<UserResponse>("/auth/me")
            setUser(response.data.user)
            setIsAuthenticated(true)
        } catch (error) {
            setUser(null)
            setIsAuthenticated(false)
        }
    }

    useEffect(() => {
        const initAuth = async () => {
            // Only check cookies when same-origin; otherwise require tokens first
            let sameOrigin = false
            try {
                sameOrigin = new URL(API_URL).origin === window.location.origin
            } catch { }

            const hasTokens = typeof tokenManager.hasTokens === 'function' && tokenManager.hasTokens()

            if (sameOrigin || hasTokens) {
                await checkAuth()
            }
            setIsLoading(false)
        }
        initAuth()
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

    const login = async (email: string, password: string) => {
        try {
            const response = await api.post<AuthResponse>("/auth/login", { email, password })
            const { user, accessToken, refreshToken } = response.data as any

            // Store tokens if provided (for cross-domain support)
            if (accessToken && refreshToken) {
                tokenManager.setTokens(accessToken, refreshToken)
            }

            setUser(user)
            setIsAuthenticated(true)

            return { success: true }
        } catch (error: any) {
            return {
                success: false,
                error: error.response?.data?.message || "Login failed"
            }
        }
    }

    const register = async (name: string, email: string, password: string) => {
        try {
            const response = await api.post<AuthResponse>('/auth/register', { name, email, password })
            const { user, accessToken, refreshToken } = response.data as any

            // Store tokens if provided (for cross-domain support)
            if (accessToken && refreshToken) {
                tokenManager.setTokens(accessToken, refreshToken)
            }

            setUser(user)
            setIsAuthenticated(true)

            return { success: true }
        } catch (error: any) {
            return {
                success: false,
                error: error.response?.data?.message || "Registration failed"
            }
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
        } catch (error) {
            // silent fail
        } finally {
            tokenManager.clearTokens() // Clear tokens on logout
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