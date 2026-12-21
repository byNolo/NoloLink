import { Link } from 'react-router-dom';
import { Lock } from 'lucide-react';

export default function Unauthorized() {
    return (
        <div className="min-h-screen bg-[#09090b] flex flex-col items-center justify-center p-4 text-zinc-100 font-sans">
            <div className="max-w-md w-full bg-[#121215] shadow-2xl shadow-black/60 rounded-2xl p-8 border border-zinc-800 text-center animate-fade-in">
                <div className="w-14 h-14 bg-red-500/10 border border-red-500/25 rounded-2xl flex items-center justify-center mx-auto mb-5">
                    <Lock className="w-7 h-7 text-red-400" />
                </div>
                <h1 className="text-4xl font-bold text-red-400 mb-2">403</h1>
                <h2 className="text-lg font-semibold text-zinc-100 mb-3">Access Denied</h2>
                <p className="text-sm text-zinc-400 mb-7">
                    You don't have permission to access this page. Please contact an administrator if you believe this is an error.
                </p>

                <Link
                    to="/"
                    className="inline-flex items-center justify-center w-full bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-zinc-100 font-semibold py-2.5 px-6 rounded-xl transition-all text-sm"
                >
                    Back to Dashboard
                </Link>
            </div>
        </div>
    );
}
