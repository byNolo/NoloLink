import { Link } from 'react-router-dom';
import { AlertTriangle } from 'lucide-react';

export default function ServerError() {
    return (
        <div className="min-h-screen bg-[#09090b] flex flex-col items-center justify-center p-4 text-zinc-100 font-sans">
            <div className="max-w-md w-full bg-[#121215] shadow-2xl shadow-black/60 rounded-2xl p-8 border border-zinc-800 text-center animate-fade-in">
                <div className="w-14 h-14 bg-amber-500/10 border border-amber-500/25 rounded-2xl flex items-center justify-center mx-auto mb-5">
                    <AlertTriangle className="w-7 h-7 text-amber-400" />
                </div>
                <h1 className="text-4xl font-bold text-amber-400 mb-2">500</h1>
                <h2 className="text-lg font-semibold text-zinc-100 mb-3">Server Error</h2>
                <p className="text-sm text-zinc-400 mb-7">
                    Oops! Something went wrong on our end. We're working to fix it. Please try again later.
                </p>

                <Link
                    to="/"
                    className="inline-flex items-center justify-center w-full bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-zinc-100 font-semibold py-2.5 px-6 rounded-xl transition-all text-sm"
                >
                    Try Again
                </Link>
            </div>
        </div>
    );
}
