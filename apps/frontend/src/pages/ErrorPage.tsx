import { useSearchParams, Link } from 'react-router-dom';
import { AlertTriangle, Ban, Clock, HelpCircle } from 'lucide-react';

export default function ErrorPage() {
    const [searchParams] = useSearchParams();
    const type = searchParams.get('type') || 'unknown';

    const errorContent = {
        expired: {
            title: 'Link Expired',
            message: 'This link has reached its expiration time.',
            icon: <Clock className="w-7 h-7 text-amber-400" />,
            badge: 'bg-amber-500/10 border-amber-500/25',
        },
        disabled: {
            title: 'Link Disabled',
            message: 'This link has been disabled by the owner.',
            icon: <Ban className="w-7 h-7 text-red-400" />,
            badge: 'bg-red-500/10 border-red-500/25',
        },
        not_found: {
            title: 'Link Not Found',
            message: "We couldn't find the link you're looking for.",
            icon: <HelpCircle className="w-7 h-7 text-zinc-400" />,
            badge: 'bg-zinc-800/80 border-zinc-700',
        },
        unknown: {
            title: 'Something Went Wrong',
            message: 'An unknown error occurred.',
            icon: <AlertTriangle className="w-7 h-7 text-zinc-400" />,
            badge: 'bg-zinc-800/80 border-zinc-700',
        },
    };

    const content = errorContent[type as keyof typeof errorContent] || errorContent.unknown;

    return (
        <div className="min-h-screen bg-[#09090b] flex flex-col items-center justify-center p-4 text-zinc-100">
            <div className="max-w-md w-full bg-[#121215] shadow-2xl shadow-black/60 rounded-2xl p-8 border border-zinc-800 text-center animate-fade-in">
                <div className={`w-14 h-14 rounded-2xl border flex items-center justify-center mx-auto mb-5 ${content.badge}`}>
                    {content.icon}
                </div>
                <h1 className="text-2xl font-bold text-zinc-100 mb-2">{content.title}</h1>
                <p className="text-zinc-400 text-sm mb-7">{content.message}</p>

                <Link
                    to="/"
                    className="inline-flex items-center justify-center w-full bg-linear-to-r from-sky-500 to-blue-600 hover:from-sky-400 hover:to-blue-500 text-white font-semibold py-2.5 px-6 rounded-xl transition-all text-sm"
                >
                    Go Home
                </Link>
            </div>
            <div className="mt-6 text-zinc-600 text-xs">&copy; 2026 NoloLink</div>
        </div>
    );
}
