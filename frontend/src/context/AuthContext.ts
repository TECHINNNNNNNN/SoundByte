import { createContext, useContext } from "react";
import type { User } from '../services/api'

interface AuthContextType {
    user: User | null;
    isLoading: boolean;
    isAuthenticated: boolean;
    login: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
    register: (name: string, email: string, password: string) => Promise<{ success: boolean; error?: string }>;
    changeName: (name: string) => Promise<{ success: boolean; error?: string }>;
    logout: () => Promise<void>;
    checkAuth: () => Promise<boolean>; // Tells whether they're logged in
}

export const AuthContext = createContext<AuthContextType | null>(null)

// Who is logged in, and how to log in and out. AuthProvider fills it.
export const useAuth = () => {
    const context = useContext(AuthContext)
    if (!context) {
        throw new Error("useAuth must be used within an AuthProvider")
    }
    return context
}
