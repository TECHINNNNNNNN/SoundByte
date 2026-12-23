import { useState } from "react";
import api, { type AxiosError } from "../services/api";
import AuthCard from "./AuthCard";

const ForgotPassword = () => {
    const [email, setEmail] = useState("");
    const [error, setError] = useState("");
    const [isLoading, setIsLoading] = useState(false);
    const [sent, setSent] = useState(false);

    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setError("");
        setIsLoading(true);

        try {
            await api.post("/auth/forgot-password", { email });
            setSent(true);
        } catch (err) {
            const message = (err as AxiosError).response?.data?.message;
            setError(message || "Something went wrong. Please try again.");
        }

        setIsLoading(false);
    };

    if (sent) {
        return (
            <AuthCard title="Check your email" subtitle="The link works once and expires in 1 hour">
                <p className="text-gray-700" role="status">
                    If <strong>{email}</strong> has an account, we've sent it a link to choose a new password.
                    Can't find it? Check your spam folder.
                </p>
            </AuthCard>
        );
    }

    return (
        <AuthCard title="Forgot password?" subtitle="We'll email you a link to choose a new one">
            <form className="space-y-6" onSubmit={handleSubmit}>
                {error && (
                    <div role="alert" className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl">
                        {error}
                    </div>
                )}
                <div>
                    <label htmlFor="email" className="block text-sm font-semibold text-gray-700 mb-2">
                        Email Address
                    </label>
                    <input
                        id="email"
                        type="email"
                        autoComplete="email"
                        required
                        className="block w-full px-3 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-purple-500/20 focus:border-purple-400 bg-white/50"
                        placeholder="you@example.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                    />
                </div>
                <button
                    type="submit"
                    disabled={isLoading}
                    className="w-full py-3.5 px-4 font-semibold rounded-xl text-white bg-gradient-to-r from-purple-600 to-pink-600 disabled:opacity-50"
                >
                    {isLoading ? "Sending..." : "Send link"}
                </button>
            </form>
        </AuthCard>
    );
};

export default ForgotPassword;
