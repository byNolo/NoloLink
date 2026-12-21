import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Check, Loader2, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { acceptInvite } from '../lib/api';

export default function AcceptInvitePage() {
    const { inviteToken } = useParams<{ inviteToken: string }>();
    const { token, isAuthenticated, login, isLoading: authLoading, refreshOrgs } = useAuth();
    const navigate = useNavigate();
    const [status, setStatus] = useState<'loading' | 'success' | 'error' | 'redirecting'>('loading');
    const [message, setMessage] = useState('');

    useEffect(() => {
        if (authLoading) return;

        if (!isAuthenticated) {
            login(`/invite/${inviteToken}`);
            setStatus('redirecting');
            return;
        }

        if (inviteToken) {
            void handleAccept();
        }
    }, [authLoading, isAuthenticated, token, inviteToken]);

    async function handleAccept() {
        if (!isAuthenticated || !inviteToken) return;
        try {
            setStatus('loading');
            await acceptInvite(token, inviteToken);
            await refreshOrgs();
            setStatus('success');
            setMessage('You have joined the organization!');
            window.setTimeout(() => navigate('/'), 1800);
        } catch (err: any) {
            setStatus('error');
            setMessage(err.message || 'Failed to accept invite. The link may have expired.');
        }
    }

    return (
        <div className="min-h-screen bg-[#09090b] text-zinc-100 flex items-center justify-center p-4">
            <div className="max-w-md w-full bg-[#121215] rounded-2xl border border-zinc-800 p-8 text-center shadow-2xl shadow-black/60 animate-fade-in">
                {(status === 'loading' || status === 'redirecting') && (
                    <>
                        <div className="w-12 h-12 mx-auto mb-5 rounded-2xl bg-sky-500/10 border border-sky-500/25 flex items-center justify-center">
                            <Loader2 className="w-6 h-6 text-sky-400 animate-spin" />
                        </div>
                        <h1 className="text-xl font-bold mb-1">
                            {status === 'loading' ? 'Accepting Invite' : 'Redirecting to Login'}
                        </h1>
                        <p className="text-zinc-400 text-sm">
                            {status === 'loading' ? 'Please wait...' : 'Please log in to accept this invite'}
                        </p>
                    </>
                )}

                {status === 'success' && (
                    <>
                        <div className="w-14 h-14 mx-auto mb-5 rounded-2xl bg-emerald-500/10 border border-emerald-500/25 flex items-center justify-center">
                            <Check className="w-7 h-7 text-emerald-400" />
                        </div>
                        <h1 className="text-xl font-bold mb-1">Welcome!</h1>
                        <p className="text-zinc-400 text-sm">{message}</p>
                        <p className="text-zinc-500 text-xs mt-3">Redirecting to dashboard...</p>
                    </>
                )}

                {status === 'error' && (
                    <>
                        <div className="w-14 h-14 mx-auto mb-5 rounded-2xl bg-red-500/10 border border-red-500/25 flex items-center justify-center">
                            <X className="w-7 h-7 text-red-400" />
                        </div>
                        <h1 className="text-xl font-bold mb-1">Invite Failed</h1>
                        <p className="text-zinc-400 text-sm mb-6">{message}</p>
                        <button
                            type="button"
                            onClick={() => navigate('/')}
                            className="px-5 py-2.5 bg-zinc-800 hover:bg-zinc-700 text-zinc-100 text-sm font-medium rounded-xl transition-colors cursor-pointer"
                        >
                            Go to Dashboard
                        </button>
                    </>
                )}
            </div>
        </div>
    );
}
