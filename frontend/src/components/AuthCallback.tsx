import { useEffect, useRef } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { noteLogin } from "../services/loginNote/loginNote";
import { useEnter } from "../hooks/useEnter/useEnter";
import { loginProblem } from "../utils/loginProblem/loginProblem";
import { savedWish, saveWish } from "../utils/proWish/proWish";

// Where Google and GitHub logins come back. The server has already put the login in the cookies.
const AuthCallback = () => {
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();
    const enter = useEnter();
    const { checkAuth } = useAuth();
    const hasStarted = useRef(false);

    useEffect(() => {
        const finishLogin = async () => {
            // Back to the login page, still knowing whether they came for Pro
            const tryAgain = (reason: string) =>
                navigate(`/login${savedWish()}`, { replace: true, state: { problem: loginProblem(reason) } });

            const error = searchParams.get("error");
            if (error) return tryAgain(error);
            if (searchParams.get("success") !== "true") return navigate('/login');

            noteLogin();
            if (!(await checkAuth())) return tryAgain('failed');

            // The wish counts once, or their next login would open the payment page again
            const wish = savedWish();
            saveWish('');
            await enter(wish);
        }

        if (hasStarted.current) return;
        hasStarted.current = true;
        finishLogin();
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
