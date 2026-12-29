import { useEffect, useRef } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { tokenManager, type Tokens } from "../services/tokenManager";
import api from "../services/api";
import SoundByteLoader from "./SoundByteLoader";
import { useEnter } from "../hooks/useEnter/useEnter";
import { loginProblem } from "../utils/loginProblem/loginProblem";
import { savedWish } from "../utils/proWish/proWish";

const AuthCallback = () => {
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();
    const enter = useEnter();
    const { checkAuth } = useAuth();
    const hasExchangedCode = useRef(false);

    useEffect(() => {
        const handleOAuthCallback = async () => {
            const success = searchParams.get("success");
            const error = searchParams.get("error");

            // Back to the login page, still knowing whether they came for Pro
            const tryAgain = (reason: string) =>
                navigate(`/login${savedWish()}`, { replace: true, state: { problem: loginProblem(reason) } });

            if (error) {
                tryAgain(error);
                return;
            }

            if (success === "true") {
                // Check if we have an auth code to exchange for tokens
                const authCode = searchParams.get("code");

                if (authCode && !hasExchangedCode.current) {
                    // Mark as attempted immediately to prevent double execution
                    hasExchangedCode.current = true;

                    // Exchange auth code for tokens (for cross-domain support)
                    try {
                        const { data } = await api.post<Tokens>('/auth/exchange', { code: authCode });
                        tokenManager.setTokens(data.accessToken, data.refreshToken);
                    } catch (error) {
                        console.error('Failed to exchange auth code:', error);
                        // The cookies may still log them in, but can need a moment to arrive
                        await new Promise((resolve) => setTimeout(resolve, 1000));
                    }

                    if (await checkAuth()) {
                        await enter(savedWish());
                    } else {
                        tryAgain('failed');
                    }
                }
            } else {
                navigate('/login');
            }
        }

        handleOAuthCallback();
    }, [searchParams, navigate, checkAuth, enter])

    return (
        <div className="min-h-screen flex items-center justify-center bg-gradient-to-b from-gray-50 to-white px-6">
            <div className="text-center">
                <SoundByteLoader size="large" message="Completing authentication..." />
                <p className="mt-6 text-sm text-gray-500">This only takes a moment.</p>
            </div>
        </div>
    );
}

export default AuthCallback;