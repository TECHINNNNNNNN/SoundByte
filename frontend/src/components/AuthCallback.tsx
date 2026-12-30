import { useEffect, useRef } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { tokenManager, type Tokens } from "../services/tokenManager";
import api from "../services/api";
import { useEnter } from "../hooks/useEnter/useEnter";
import { loginProblem } from "../utils/loginProblem/loginProblem";
import { savedWish, saveWish } from "../utils/proWish/proWish";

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
                        // The wish counts once, or their next login would open the payment page again
                        const wish = savedWish();
                        saveWish('');
                        await enter(wish);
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

    // Usually it's dark for a moment and then the table fades in. The words only come when that takes long.
    return (
        <p
            role="status"
            className="grid min-h-svh place-items-center font-[Charm] text-2xl text-[#d9ccbf] animate-appear [animation-delay:2s] [animation-fill-mode:backwards]"
        >
            One moment
        </p>
    );
}

export default AuthCallback;