import { Link } from 'react-router-dom';
import { FileQuestion } from 'lucide-react';

export default function NotFound() {
    return (
        <div className="min-h-screen bg-[#09090b] flex flex-col items-center justify-center p-4 text-zinc-100 font-sans">
            <div className="max-w-md w-full bg-[#121215] shadow-2xl shadow-black/60 rounded-2xl p-8 border border-zinc-800 text-center animate-fade-in">
                <div className="w-14 h-14 bg-zinc-900 border border-zinc-800 rounded-2xl flex items-center justify-center mx-auto mb-5">
                    <FileQuestion className="w-7 h-7 text-zinc-400" />
                </div>
                <h1 className="text-4xl font-bold bg-linear-to-r from-sky-400 to-blue-500 bg-clip-text text-transparent mb-2">
                    404
                </h1>
                <h2 className="text-lg font-semibold text-zinc-100 mb-3">Page Not Found</h2>
                <p className="text-sm text-zinc-400 mb-7">
                    The link you are looking for might have been removed, had its name changed, or is temporarily unavailable.
                </p>

                <Link
                    to="/"
                    className="inline-flex items-center justify-center w-full bg-linear-to-r from-sky-500 to-blue-600 hover:from-sky-400 hover:to-blue-500 text-white font-semibold py-2.5 px-6 rounded-xl transition-all text-sm"
                >
                    Go Home
                </Link>
            </div>
        </div>
    );
}
