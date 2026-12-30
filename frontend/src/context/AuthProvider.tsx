import { useCallback, useEffect, useState } from "react";
import { AuthContext } from './AuthContext'
import api, { type User, type UserResponse, type AxiosError } from '../services/api'
import { endLogin } from '../services/endLogin/endLogin'
import { isLeaving, noteLogin, onOtherTabChange, seemsLoggedIn } from '../services/loginNote/loginNote'
import { takeTurns } from '../services/takeTurns/takeTurns'
import { askAgain } from '../utils/askAgain/askAgain'

const askToLogOut = () => api.post("/auth/logout")

// Keeps track of who is logged in. Pages read it with useAuth.
export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
    const [user, setUser] = useState<User | null>(null)
    const [isLoading, setIsLoading] = useState(seemsLoggedIn)
    const [isAuthenticated, setIsAuthenticated] = useState(false)

    const forget = useCallback(() => {
        setUser(null)
        setIsAuthenticated(false)
    }, [])

    const checkAuth = useCallback(async () => {
        try {
            // When the login is really over, the note is gone after the first time
            const response = await askAgain(() => api.get<UserResponse>("/auth/me"), seemsLoggedIn)
            setUser(response.data.user)
            setIsAuthenticated(true)
            return true
        } catch {
            forget()
            return false
        }
    }, [forget])

    // They changed their password on another device, for example, so this login has ended too
    useEffect(() => {
        api.onLoginOver = forget
    }, [forget])

    useEffect(() => {
        if (isLeaving()) endLogin(askToLogOut) // The server couldn't be reached last time
        if (isLoading) checkAuth().then(() => setIsLoading(false))
    }, [isLoading, checkAuth])

    // Follow what happens in other tabs: a logout there is a logout here too
    useEffect(() => onOtherTabChange(async () => {
        if (isLoading) return // Still checking the login itself

        if (!seemsLoggedIn()) return forget()

        try {
            const { data } = await api.get<UserResponse>("/auth/me")
            // Someone else signed in, so don't leave the last person's page open
            if (data.user.id !== user?.id) window.location.reload()
        } catch (error) {
            console.error('Could not check the login from another tab:', error)
        }
    }), [user?.id, isLoading, forget])

    const signIn = (url: string, details: object) => takeTurns(async () => {
        const { data } = await api.post<UserResponse>(url, details)
        noteLogin()
        setUser(data.user)
        setIsAuthenticated(true)
    })

    const login = async (email: string, password: string) => {
        try {
            await signIn("/auth/login", { email, password })
            return { success: true }
        } catch (error) {
            return { success: false, error: (error as AxiosError).response?.data?.message || "Login failed" }
        }
    }

    const register = async (name: string, email: string, password: string) => {
        try {
            await signIn("/auth/register", { name, email, password })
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
        await endLogin(askToLogOut)
        forget()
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
