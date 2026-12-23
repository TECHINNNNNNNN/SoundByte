import { useState } from "react";
import toast from "react-hot-toast";
import { useAuth } from "../context/AuthContext";

// The name on the profile page, with a way to change it
const EditName = () => {
    const { user, changeName } = useAuth();
    const [draft, setDraft] = useState<string | null>(null); // Null when they aren't editing
    const [isSaving, setIsSaving] = useState(false);

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSaving(true);

        const result = await changeName(draft ?? "");
        if (result.success) {
            setDraft(null);
            toast.success("Name changed");
        } else {
            toast.error(result.error || "Something went wrong. Please try again.");
        }

        setIsSaving(false);
    };

    if (draft === null) {
        return (
            <div>
                <p className="text-sm font-medium text-gray-700 mb-1">Name</p>
                <div className="flex items-center gap-3">
                    <p className="text-gray-800 break-words min-w-0">{user?.name || "Not set"}</p>
                    <button
                        type="button"
                        onClick={() => setDraft(user?.name || "")}
                        aria-label="Edit name"
                        className="text-sm font-semibold text-purple-600 hover:underline cursor-pointer"
                    >
                        Edit
                    </button>
                </div>
            </div>
        );
    }

    return (
        <form onSubmit={handleSave}>
            <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-1">
                Name
            </label>
            <div className="flex flex-wrap items-center gap-2">
                <input
                    id="name"
                    type="text"
                    autoComplete="name"
                    autoFocus
                    maxLength={50}
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    className="flex-1 min-w-48 px-3 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-400"
                />
                <button
                    type="submit"
                    disabled={isSaving || !draft.trim()}
                    className="bg-purple-600 text-white px-4 py-2 rounded-xl cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                >
                    {isSaving ? "Saving..." : "Save"}
                </button>
                <button
                    type="button"
                    onClick={() => setDraft(null)}
                    disabled={isSaving}
                    className="text-gray-600 px-3 py-2 cursor-pointer disabled:opacity-50"
                >
                    Cancel
                </button>
            </div>
        </form>
    );
};

export default EditName;
