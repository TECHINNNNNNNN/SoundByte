import { useState } from "react";
import { useLocation } from "react-router-dom";
import api, { type AxiosError } from "../services/api";
import AuthCard from "./AuthCard";

const Unsubscribe = () => {
    const [error, setError] = useState("");
    const [isLoading, setIsLoading] = useState(false);
    const [stopped, setStopped] = useState(false);

    // The emailed link carries the token after the #
    const token = useLocation().hash.slice(1);

    const handleStop = async () => {
        setError("");
        setIsLoading(true);

        try {
            await api.post("/digests/unsubscribe", { token });
            setStopped(true);
        } catch (err) {
            const linkFailed = (err as AxiosError).response?.status === 400;
            setError(linkFailed
                ? "This link doesn't work. Try the one in your latest email, or sign in and pause the digest there."
                : "Something went wrong. Please try again.");
        }

        setIsLoading(false);
    };

    if (stopped) {
        return (
            <AuthCard title="Stopped" subtitle="You won't get any more episodes of this digest">
                <p className="text-gray-700" role="status">
                    Changed your mind? Sign in and switch it back on from your dashboard.
                </p>
            </AuthCard>
        );
    }

    return (
        <AuthCard title="Stop these emails?" subtitle="No more episodes or emails from this digest">
            {error && (
                <div role="alert" className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl">
                    {error}
                </div>
            )}
            <button
                type="button"
                onClick={handleStop}
                disabled={isLoading}
                className="w-full py-3.5 px-4 font-semibold rounded-xl text-white bg-gradient-to-r from-purple-600 to-pink-600 disabled:opacity-50"
            >
                {isLoading ? "Stopping..." : "Stop"}
            </button>
        </AuthCard>
    );
};

export default Unsubscribe;
