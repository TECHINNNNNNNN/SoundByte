import axios from "axios"
import { tokenManager } from "./tokenManager"

// Define types manually to avoid axios type import issues
interface AxiosInstance {
    <T = any>(config: AxiosRequestConfig): Promise<AxiosResponse<T>>;
    <T = any>(url: string, config?: AxiosRequestConfig): Promise<AxiosResponse<T>>;
    get: <T = any>(url: string, config?: AxiosRequestConfig) => Promise<AxiosResponse<T>>;
    post: <T = any>(url: string, data?: any, config?: AxiosRequestConfig) => Promise<AxiosResponse<T>>;
    put: <T = any>(url: string, data?: any, config?: AxiosRequestConfig) => Promise<AxiosResponse<T>>;
    delete: <T = any>(url: string, config?: AxiosRequestConfig) => Promise<AxiosResponse<T>>;
    patch: <T = any>(url: string, data?: any, config?: AxiosRequestConfig) => Promise<AxiosResponse<T>>;
    interceptors: {
        request: {
            use: (onFulfilled: (config: AxiosRequestConfig) => AxiosRequestConfig, onRejected?: (error: AxiosError) => Promise<AxiosError>) => void;
        };
        response: {
            use: (onFulfilled: (response: AxiosResponse) => AxiosResponse, onRejected?: (error: AxiosError) => Promise<any>) => void;
        };
    };
}
type AxiosRequestConfig = any;
type AxiosResponse<T = any> = {
    data: T;
    status: number;
    statusText: string;
    headers: any;
    config: AxiosRequestConfig;
};
export type AxiosError = {
    response?: {
        status: number;
        data: any;
    };
    config?: AxiosRequestConfig;
    message: string;
};

import { API_URL } from '../config/api';

const API_BASE_URL = API_URL;

// Type definitions based on your backend API and Prisma schema
export interface User {
    id: string;
    name: string | null;
    email: string;
    avatar: string | null;
}

export interface AuthResponse {
    message: string;
    user: User;
}

export interface RefreshResponse {
    message: string;
}

export interface UserResponse {
    user: User;
}

export interface ErrorResponse {
    message?: string;
    error?: string;
}

type RefreshSubscriber = () => void;

// Extend AxiosRequestConfig to include our custom _retry property
interface ExtendedAxiosRequestConfig extends AxiosRequestConfig {
    _retry?: boolean;
    headers?: any;
}

class ApiClient {
    private isRefreshing: boolean;
    private refreshSubscribers: RefreshSubscriber[];
    private instance: AxiosInstance;

    constructor() {
        this.isRefreshing = false;
        this.refreshSubscribers = [];

        this.instance = (axios as any).create({
            baseURL: API_BASE_URL,
            timeout: 10000,
            withCredentials: true, // Critical: Always send cookies with requests
            headers: {
                "Content-Type": "application/json",
            }
        })

        this.setupInterceptors()
    }

    private setupInterceptors(): void {
        // Request interceptor - Add Bearer token if available
        this.instance.interceptors.request.use(
            (config) => {
                // Always use the current token. A retried request still carries the
                // expired one from its first attempt, so it has to be replaced.
                const token = tokenManager.getAccessToken();
                if (token) {
                    config.headers['Authorization'] = `Bearer ${token}`;
                }
                return config;
            },
            (error) => Promise.reject(error)
        );

        // Response interceptor - Handle token refresh automatically
        this.instance.interceptors.response.use(
            (response: AxiosResponse) => response, // Pass through successful responses
            async (error: AxiosError) => {
                const originalRequest = error.config as ExtendedAxiosRequestConfig;

                // Don't retry for auth exchange endpoint - auth codes are single use
                if (originalRequest?.url?.includes('/auth/exchange')) {
                    return Promise.reject(error);
                }

                // Check if it's a 401 error and we haven't already tried to refresh
                if (error.response?.status === 401 && originalRequest && !originalRequest._retry) {
                    originalRequest._retry = true;

                    // If already refreshing, queue this request
                    if (this.isRefreshing) {
                        return new Promise<AxiosResponse>((resolve) => {
                            this.refreshSubscribers.push(() => {
                                resolve(this.instance(originalRequest))
                            })
                        })
                    }

                    // If no refresh token available, bail early
                    if (!tokenManager.getRefreshToken || !tokenManager.getRefreshToken()) {
                        return Promise.reject(error)
                    }

                    // Start refresh process
                    this.isRefreshing = true;

                    try {
                        // Use header-based refresh via tokenManager to avoid Safari ITP cookie issues
                        const refreshed = await tokenManager.refreshAccessToken();
                        if (!refreshed) {
                            throw new Error('Refresh via header failed');
                        }

                        // Process queued requests
                        this.refreshSubscribers.forEach((callback: RefreshSubscriber) => callback());
                        this.refreshSubscribers = [];

                        // Retry original request - Authorization header will be added by request interceptor
                        return this.instance(originalRequest)

                    } catch (refreshError) {
                        console.error("Token refresh failed:", refreshError)

                        // Clear any stored auth state and queued requests; let callers handle navigation
                        try { tokenManager.clearTokens(); } catch { }
                        this.refreshSubscribers = [];
                        return Promise.reject(refreshError)

                    } finally {
                        this.isRefreshing = false;
                    }
                }

                return Promise.reject(error)
            }
        )
    }


    get<T = any>(url: string, config: AxiosRequestConfig = {}): Promise<AxiosResponse<T>> {
        return this.instance.get<T>(url, config)
    }

    post<T = any>(url: string, data: any = {}, config: AxiosRequestConfig = {}): Promise<AxiosResponse<T>> {
        return this.instance.post<T>(url, data, config)
    }

    put<T = any>(url: string, data: any = {}, config: AxiosRequestConfig = {}): Promise<AxiosResponse<T>> {
        return this.instance.put<T>(url, data, config)
    }

    delete<T = any>(url: string, config: AxiosRequestConfig = {}): Promise<AxiosResponse<T>> {
        return this.instance.delete<T>(url, config)
    }

    patch<T = any>(url: string, data: any = {}, config: AxiosRequestConfig = {}): Promise<AxiosResponse<T>> {
        return this.instance.patch<T>(url, data, config)
    }
}

const api = new ApiClient();
export default api;