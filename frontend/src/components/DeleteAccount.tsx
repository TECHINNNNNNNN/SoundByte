import { useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { useAuth } from "../context/AuthContext";
import api, { type AxiosError } from "../services/api";

// Lets someone delete their account for good, once they've typed their email
const DeleteAccount = ({ hasPlan }: { hasPlan: boolean }) => {
    const { user, logout } = useAuth();
    const navigate = useNavigate();
    const [isOpen, setIsOpen] = useState(false);
    const [email, setEmail] = useState("");
    const [isDeleting, setIsDeleting] = useState(false);

    const matches = email.trim().toLowerCase() === user?.email.toLowerCase();

    const handleClose = () => {
        setIsOpen(false);
        setEmail("");
    };

    const handleDelete = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsDeleting(true);

        try {
            // Can take a few seconds, because Stripe and the audio files come first
            await api.delete("/auth/me", { data: { email }, timeout: 30000 });
            navigate("/", { replace: true });
            window.scrollTo(0, 0); // This button is at the bottom of a long page
            toast.success("Your account is deleted");
            await logout();
        } catch (err) {
            toast.error((err as AxiosError).response?.data?.message || "Something went wrong. Please try again.");
            setIsDeleting(false);
        }
    };

    if (!isOpen) {
        return (
            <button
                type="button"
                onClick={() => setIsOpen(true)}
                className="text-sm font-semibold text-red-600 hover:underline cursor-pointer"
            >
                Delete account
            </button>
        );
    }

    return (
        <form onSubmit={handleDelete} className="space-y-4">
            <h3 className="text-lg font-semibold">Delete account</h3>
            <p className="text-gray-700">
                This erases your digests, episodes and chats for good. It can't be undone.
                {hasPlan && " Your Pro plan ends right away, without a refund for the rest of the month."}
            </p>
            <div>
                <label htmlFor="confirm-delete" className="block text-sm font-medium text-gray-700 mb-1 break-words">
                    Type {user?.email} to confirm
                </label>
                <input
                    id="confirm-delete"
                    type="text"
                    inputMode="email"
                    autoComplete="off"
                    autoCapitalize="none"
                    autoFocus
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-400"
                />
            </div>
            <div className="flex flex-wrap items-center gap-2">
                <button
                    type="submit"
                    disabled={isDeleting || !matches}
                    className="bg-red-600 text-white px-4 py-2 rounded-xl cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                >
                    {isDeleting ? "Deleting..." : "Delete forever"}
                </button>
                <button
                    type="button"
                    onClick={handleClose}
                    disabled={isDeleting}
                    className="text-gray-600 px-3 py-2 cursor-pointer disabled:opacity-50"
                >
                    Cancel
                </button>
            </div>
        </form>
    );
};

export default DeleteAccount;
