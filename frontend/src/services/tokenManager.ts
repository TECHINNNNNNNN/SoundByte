const KEY = 'soundbyte_tokens';

export interface Tokens {
    accessToken: string;
    refreshToken: string;
}

// Only used when the browser blocks localStorage
let inMemory: Tokens | null = null;

// Every tab shares localStorage, so read it each time. Another tab may have changed it.
const readTokens = (): Tokens | null => {
    try {
        return JSON.parse(localStorage.getItem(KEY) ?? 'null');
    } catch {
        return inMemory;
    }
};

export const setTokens = (accessToken: string, refreshToken: string): void => {
    inMemory = { accessToken, refreshToken };
    try {
        localStorage.setItem(KEY, JSON.stringify(inMemory));
    } catch (error) {
        console.error('Error saving tokens:', error);
    }
};

export const getAccessToken = (): string | null => readTokens()?.accessToken ?? null;

export const getRefreshToken = (): string | null => readTokens()?.refreshToken ?? null;

export const hasTokens = (): boolean => readTokens() !== null;

export const clearTokens = (): void => {
    inMemory = null;
    try {
        localStorage.removeItem(KEY);
    } catch (error) {
        console.error('Error clearing tokens:', error);
    }
};

const renew = async (): Promise<boolean> => {
    const refreshToken = getRefreshToken();
    if (!refreshToken) return false;

    const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';
    const response = await fetch(`${apiUrl}/auth/refresh`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${refreshToken}`
        },
        credentials: 'include',
        signal: AbortSignal.timeout(10000)
    });
    const data = response.ok ? await response.json() : null;

    // Someone logged out or switched account in another tab while we waited
    if (getRefreshToken() !== refreshToken) return hasTokens();

    if (data) {
        setTokens(data.accessToken, data.refreshToken);
        return true;
    }

    // Only a 401 means the login is over. Anything else may just be a bad moment.
    if (response.status === 401) clearTokens();
    return false;
};

// Tabs take turns, because each refresh token works only once. If two tabs used the
// same one, the slower tab would be refused and log everyone out.
export const refreshAccessToken = async (): Promise<boolean> => {
    const before = getAccessToken();
    const takeTurn = async () => (getAccessToken() === before ? renew() : hasTokens());

    try {
        return await (navigator.locks ? navigator.locks.request(KEY, takeTurn) : takeTurn());
    } catch (error) {
        console.error('Token refresh failed:', error);
        return false;
    }
};

// Runs the callback when another tab logs in, logs out or renews. Returns a way to stop.
export const onOtherTabChange = (callback: () => void): (() => void) => {
    const listener = (event: StorageEvent) => {
        if (event.key === KEY || event.key === null) callback();
    };
    window.addEventListener('storage', listener);
    return () => window.removeEventListener('storage', listener);
};

// Export all functions as a namespace object for convenience
export const tokenManager = {
    setTokens,
    getAccessToken,
    getRefreshToken,
    clearTokens,
    refreshAccessToken,
    hasTokens,
    onOtherTabChange
};
