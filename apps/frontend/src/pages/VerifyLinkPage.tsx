import { useState, useEffect } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { Lock } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function VerifyLinkPage() {
    const { shortCode } = useParams();
    const [searchParams] = useSearchParams();
    const hasPassword = searchParams.get('pwd') === '1';
    const hasLogin = searchParams.get('login') === '1';

    const { token, user, login, isAuthenticated } = useAuth();

    const [password, setPassword] = useState('');
    const [error, setError] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(false);

    useEffect(() => {
        if (hasLogin && isAuthenticated) {
            void verifyAccess();
        }
    }, [hasLogin, isAuthenticated]);

    async function verifyAccess(e?: React.FormEvent) {
        if (e) e.preventDefault();

        setIsLoading(true);
        setError(null);

        try {
            const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3071';
            const headers: Record<string, string> = {
                'Content-Type': 'application/json',
            };
            if (token) {
                headers['Authorization'] = `Bearer ${token}`;
            }

            const response = await fetch(`${apiUrl}/api/verify/${shortCode}`, {
                method: 'POST',
                headers,
                credentials: 'include',
                body: JSON.stringify({ password: password || undefined }),
            });

            if (response.ok) {
                const data = await response.json();
                if (data.original_url) {
                    try {
                        const parsed = new URL(data.original_url);
                        if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
                            window.location.href = parsed.href;
                        } else {
                            setError('Blocked redirect to an unsafe URL.');
                        }
                    } catch {
                        setError('Blocked redirect to an unsafe URL.');
                    }
                } else {
                    setError('Unexpected response from server.');
                }
            } else {
                const errData = await response.json();
                setError(errData.detail || 'Access denied.');
            }
        } catch (err) {
            setError('Failed to verify access.');
            console.error(err);
        } finally {
            setIsLoading(false);
        }
    }

    return (
        <div className="min-h-screen bg-[#09090b] flex flex-col items-center justify-center p-4 text-zinc-100 relative overflow-hidden">
            <div className="pointer-events-none absolute -top-32 left-1/2 -translate-x-1/2 w-[500px] h-[300px] rounded-full bg-sky-500/10 blur-3xl" />

            <div className="relative max-w-md w-full bg-[#121215] rounded-2xl shadow-2xl shadow-black/60 border border-zinc-800 p-8 animate-fade-in">
                <div className="text-center mb-6">
                    <div className="w-14 h-14 bg-zinc-900 border border-zinc-800 rounded-2xl flex items-center justify-center mx-auto mb-4">
                        <Lock className="w-6 h-6 text-sky-400" />
                    </div>
                    <h1 className="text-2xl font-bold text-zinc-100 mb-2">Restricted Access</h1>
                    <p className="text-sm text-zinc-400">
                        {hasPassword && hasLogin
                            ? 'Enter password OR login to access.'
                            : hasPassword
                                ? 'Enter password to access.'
                                : 'Login to access.'}
                    </p>
                </div>

                <div className="space-y-5">
                    {hasPassword && (
                        <form onSubmit={verifyAccess} className="space-y-3">
                            <input
                                type="password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                placeholder="Enter password"
                                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-3 text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-sky-500/60 focus:ring-1 focus:ring-sky-500/30"
                                autoFocus={!hasLogin}
                            />
                            <button
                                type="submit"
                                disabled={isLoading}
                                className="w-full bg-linear-to-r from-sky-500 to-blue-600 hover:from-sky-400 hover:to-blue-500 text-white font-semibold py-3 px-6 rounded-xl transition-all disabled:opacity-50 text-sm cursor-pointer"
                            >
                                {isLoading ? 'Verifying...' : 'Access via Password'}
                            </button>
                        </form>
                    )}

                    {hasPassword && hasLogin && (
                        <div className="text-center text-zinc-500 text-xs font-semibold relative py-1">
                            <span className="bg-[#121215] px-2.5 relative z-10">OR</span>
                            <div className="absolute top-1/2 left-0 w-full border-t border-zinc-800" />
                        </div>
                    )}

                    {hasLogin && (
                        <div>
                            {!isAuthenticated ? (
                                <button
                                    type="button"
                                    onClick={() => login(window.location.href)}
                                    className="w-full bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-zinc-100 font-semibold py-3 px-6 rounded-xl transition-all text-sm cursor-pointer"
                                >
                                    Login with KeyN
                                </button>
                            ) : (
                                <div className="text-center">
                                    <p className="text-sm text-zinc-400 mb-4">
                                        Logged in as <span className="text-zinc-100 font-medium">{user?.email}</span>
                                    </p>
                                    <button
                                        type="button"
                                        onClick={() => void verifyAccess()}
                                        disabled={isLoading}
                                        className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-semibold py-3 px-6 rounded-xl transition-all disabled:opacity-50 text-sm cursor-pointer"
                                    >
                                        Access via Login
                                    </button>
                                </div>
                            )}
                        </div>
                    )}
                </div>

                {error && (
                    <div className="mt-5 p-3 bg-red-500/10 border border-red-500/25 rounded-xl text-red-400 text-xs text-center">
                        {error}
                    </div>
                )}
            </div>
        </div>
    );
}
