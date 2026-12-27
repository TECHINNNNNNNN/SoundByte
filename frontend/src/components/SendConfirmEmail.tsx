import { useState } from "react";
import toast from "react-hot-toast";
import { useAuth } from "../context/AuthContext";
import api, { type AxiosError } from "../services/api";

// The button that emails someone a new link to confirm their address
const SendConfirmEmail = () => {
    const [isSending, setIsSending] = useState(false);
    const { checkAuth } = useAuth();

    const handleSend = async () => {
        setIsSending(true);

        try {
            const { data } = await api.post<{ message: string; alreadyConfirmed?: boolean }>("/auth/send-confirm-email");
            toast.success(data.message);
            // They confirmed in another tab, so this one is out of date
            if (data.alreadyConfirmed) await checkAuth();
        } catch (err) {
            toast.error((err as AxiosError).response?.data?.message || "Something went wrong. Please try again.");
        }

        setIsSending(false);
    };

    return (
        <button
            type="button"
            onClick={handleSend}
            disabled={isSending}
            className="font-semibold underline cursor-pointer disabled:opacity-50"
        >
            {isSending ? "Sending..." : "Send a new link"}
        </button>
    );
};

export default SendConfirmEmail;
