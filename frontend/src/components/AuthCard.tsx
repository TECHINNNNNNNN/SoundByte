import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import GradientMesh from "./GradientMesh";
import SoundByteIcon from "./SoundByteIcon";

interface AuthCardProps {
    title: string;
    subtitle: string;
    children: ReactNode;
    signedIn?: boolean; // Links to the dashboard instead of the sign-in page
}

// The logo, heading and white card shared by the password, unsubscribe and confirm pages
const AuthCard = ({ title, subtitle, children, signedIn = false }: AuthCardProps) => (
    <div className="min-h-screen flex items-center justify-center relative py-12 px-4 sm:px-6 lg:px-8">
        <GradientMesh />
        <div className="max-w-md w-full space-y-8 relative z-10">
            <div className="text-center">
                <div className="flex justify-center mb-4">
                    <SoundByteIcon size={120} animated={true} />
                </div>
                <h2 className="pb-1 text-4xl font-black bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">
                    {title}
                </h2>
                <p className="mt-2 text-gray-600">{subtitle}</p>
            </div>
            <div className="space-y-6 bg-white/80 backdrop-blur-xl p-8 rounded-3xl shadow-2xl border border-white/20">
                {children}
                <div className="text-center pt-4 border-t border-gray-100">
                    <Link to={signedIn ? "/dashboard" : "/login"} className="text-sm font-semibold text-purple-600 hover:text-purple-700">
                        {signedIn ? "Go to my dashboard" : "Go to sign in"}
                    </Link>
                </div>
            </div>
        </div>
    </div>
);

export default AuthCard;
