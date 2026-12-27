import axios, {
    type AxiosError as AxiosErrorWith,
    type AxiosInstance,
    type AxiosRequestConfig,
    type AxiosResponse,
    type InternalAxiosRequestConfig,
} from "axios"
import { tokenManager, type Tokens } from "./tokenManager"
import { API_URL } from '../config/api'

export interface User {
    id: string;
    name: string | null;
    email: string;
    avatar: string | null;
    emailVerified: boolean;
}

export interface AuthResponse extends Tokens {
    message: string;
    user: User;
}

export interface UserResponse {
    user: User;
}

// What the server sends along when something goes wrong
interface ErrorResponse {
    message?: string;
    error?: string;
}

export type AxiosError = AxiosErrorWith<ErrorResponse>;

type RetriedRequest = InternalAxiosRequestConfig & { _retry?: boolean };

class ApiClient {
    private isRefreshing = false;
    private refreshSubscribers: (() => void)[] = [];
    private instance: AxiosInstance;

    constructor() {
        this.instance = axios.create({
            baseURL: API_URL,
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
        this.instance.interceptors.request.use((config) => {
            // Always use the current token. A retried request still carries the
            // expired one from its first attempt, so it has to be replaced.
            const token = tokenManager.getAccessToken();
            if (token) {
                config.headers['Authorization'] = `Bearer ${token}`;
            }
            return config;
        });

        // Response interceptor - Handle token refresh automatically
        this.instance.interceptors.response.use(
            (response) => response, // Pass through successful responses
            async (error: AxiosError) => {
                const originalRequest: RetriedRequest | undefined = error.config;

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
                    if (!tokenManager.getRefreshToken()) {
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
                        this.refreshSubscribers.forEach((callback) => callback());
                        this.refreshSubscribers = [];

                        // Retry original request - Authorization header will be added by request interceptor
                        return this.instance(originalRequest)

                    } catch (refreshError) {
                        console.error("Token refresh failed:", refreshError)

                        // tokenManager already logged them out if the login is really over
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

    get<T = unknown>(url: string, config: AxiosRequestConfig = {}): Promise<AxiosResponse<T>> {
        return this.instance.get<T>(url, config)
    }

    post<T = unknown>(url: string, data: unknown = {}, config: AxiosRequestConfig = {}): Promise<AxiosResponse<T>> {
        return this.instance.post<T>(url, data, config)
    }

    put<T = unknown>(url: string, data: unknown = {}, config: AxiosRequestConfig = {}): Promise<AxiosResponse<T>> {
        return this.instance.put<T>(url, data, config)
    }

    delete<T = unknown>(url: string, config: AxiosRequestConfig = {}): Promise<AxiosResponse<T>> {
        return this.instance.delete<T>(url, config)
    }

    patch<T = unknown>(url: string, data: unknown = {}, config: AxiosRequestConfig = {}): Promise<AxiosResponse<T>> {
        return this.instance.patch<T>(url, data, config)
    }
}

const api = new ApiClient();
export default api;
