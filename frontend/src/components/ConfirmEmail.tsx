import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import api, { type AxiosError } from "../services/api";
import AuthCard from "./AuthCard";
import SendConfirmEmail from "./SendConfirmEmail";

// The page behind the emailed link. You have to be signed in, so it confirms right away.
const ConfirmEmail = () => {
    const [confirmed, setConfirmed] = useState(false);
    const [error, setError] = useState("");
    const { user, checkAuth } = useAuth();
    const checked = useRef<string | null>(null);

    // The emailed link carries the token after the #
    const token = useLocation().hash.slice(1);

    useEffect(() => {
        // Once per link
        if (checked.current === token) return;
        checked.current = token;

        const confirm = async () => {
            setError("");
            try {
                await api.post("/auth/confirm-email", { token });
                setConfirmed(true);
                await checkAuth(); // So the dashboard stops asking
            } catch (err) {
                setError((err as AxiosError).response?.data?.message || "Something went wrong. Please try again.");
            }
        };
        confirm();
    }, [token, checkAuth]);

    if (confirmed) {
        return (
            <AuthCard title="Email confirmed" subtitle="Your episodes will come to this address" signedIn>
                <p className="text-gray-700" role="status">
                    If you've ordered a show that starts right away, we're making your first episode now.
                </p>
            </AuthCard>
        );
    }

    if (error) {
        return (
            <AuthCard title="That didn't work" subtitle={`You're signed in as ${user?.email}`} signedIn>
                <div role="alert" className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl">
                    {error} <SendConfirmEmail />
                </div>
            </AuthCard>
        );
    }

    return (
        <AuthCard title="Confirming..." subtitle="This only takes a moment" signedIn>
            <p className="text-gray-700" role="status">Checking your link.</p>
        </AuthCard>
    );
};

export default ConfirmEmail;
