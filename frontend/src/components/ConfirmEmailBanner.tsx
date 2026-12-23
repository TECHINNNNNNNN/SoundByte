import { useAuth } from "../context/AuthContext";
import SendConfirmEmail from "./SendConfirmEmail";

// Reminds people to confirm their email, because no episodes are made until they do
const ConfirmEmailBanner = () => {
    const { user } = useAuth();
    if (user?.emailVerified !== false) return null;

    return (
        <div role="status" className="mb-8 px-6 py-4 text-amber-800 bg-amber-50 border border-amber-200 rounded-2xl">
            <p className="font-semibold">Confirm your email to get your episodes</p>
            <p className="mt-1 text-sm break-words">
                Click the link we sent to {user.email}. Can't find it? Check your spam folder. <SendConfirmEmail />
            </p>
        </div>
    );
};

export default ConfirmEmailBanner;
