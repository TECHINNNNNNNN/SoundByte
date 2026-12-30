import axios, {
    type AxiosError as AxiosErrorWith,
    type AxiosInstance,
    type AxiosRequestConfig,
    type AxiosResponse,
    type InternalAxiosRequestConfig,
} from "axios"
import { API_URL } from '../config/api'
import { seemsLoggedIn } from './loginNote/loginNote'
import { renewLogin } from './renewLogin/renewLogin'

export interface User {
    id: string;
    name: string | null;
    email: string;
    avatar: string | null;
    emailVerified: boolean;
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

// These change the login itself, so a 401 is their real answer: a wrong password, for example
const CHANGES_LOGIN = ['/auth/login', '/auth/register', '/auth/refresh', '/auth/logout'];

class ApiClient {
    // AuthProvider fills this in, so the page doesn't stay open when the login has ended
    onLoginOver: () => void = () => {};
    private instance: AxiosInstance;

    constructor() {
        this.instance = axios.create({
            baseURL: API_URL,
            timeout: 10000,
            withCredentials: true, // Sends the login cookies along
            headers: {
                "Content-Type": "application/json",
            }
        })

        this.instance.interceptors.response.use(
            (response) => response,
            (error: AxiosError) => this.renewAndRetry(error)
        )
    }

    // After 15 minutes the access token runs out and the server says 401. Then we get a new one and ask once more.
    private async renewAndRetry(error: AxiosError): Promise<AxiosResponse> {
        const request: RetriedRequest | undefined = error.config;
        if (error.response?.status !== 401 || !request || request._retry) throw error;
        if (CHANGES_LOGIN.includes(request.url ?? '') || !seemsLoggedIn()) throw error;

        request._retry = true;
        if (await renewLogin(() => this.post('/auth/refresh'))) return this.instance(request);
        if (!seemsLoggedIn()) this.onLoginOver();
        throw new Error('Could not renew the login');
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
