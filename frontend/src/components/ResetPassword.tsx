import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import api, { type AxiosError } from "../services/api";
import AuthCard from "./AuthCard";

const inputClass = "block w-full px-3 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-purple-500/20 focus:border-purple-400 bg-white/50";

const ResetPassword = () => {
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [error, setError] = useState("");
    const [linkFailed, setLinkFailed] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const navigate = useNavigate();

    // The emailed link carries the token after the #
    const token = useLocation().hash.slice(1);

    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();

        setLinkFailed(false);

        if (password !== confirmPassword) {
            setError("Passwords do not match");
            return;
        }

        setError("");
        setIsLoading(true);

        try {
            await api.post("/auth/reset-password", { token, password });
            toast.success("Password changed. Please sign in.");
            navigate("/login", { replace: true });
        } catch (err) {
            const response = (err as AxiosError).response;
            setError(response?.data?.message || "Something went wrong. Please try again.");
            setLinkFailed(response?.status === 400);
            setIsLoading(false);
        }
    };

    return (
        <AuthCard title="New password" subtitle="This signs you out on all your devices">
            <form className="space-y-6" onSubmit={handleSubmit}>
                {error && (
                    <div role="alert" className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl">
                        {error}{" "}
                        {linkFailed && (
                            <Link to="/forgot-password" className="font-semibold underline">
                                Get a new link
                            </Link>
                        )}
                    </div>
                )}
                <div>
                    <label htmlFor="password" className="block text-sm font-semibold text-gray-700 mb-2">
                        New password
                    </label>
                    <input
                        id="password"
                        type="password"
                        autoComplete="new-password"
                        minLength={8}
                        required
                        className={inputClass}
                        placeholder="At least 8 characters"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                    />
                </div>
                <div>
                    <label htmlFor="confirmPassword" className="block text-sm font-semibold text-gray-700 mb-2">
                        Type it again
                    </label>
                    <input
                        id="confirmPassword"
                        type="password"
                        autoComplete="new-password"
                        required
                        className={inputClass}
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                    />
                </div>
                <button
                    type="submit"
                    disabled={isLoading}
                    className="w-full py-3.5 px-4 font-semibold rounded-xl text-white bg-gradient-to-r from-purple-600 to-pink-600 disabled:opacity-50"
                >
                    {isLoading ? "Saving..." : "Change password"}
                </button>
            </form>
        </AuthCard>
    );
};

export default ResetPassword;
