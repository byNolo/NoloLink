import { useState, useRef, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Check, ChevronDown, LogOut, Settings } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
    const { user, logout, orgs, currentOrg, switchOrg } = useAuth();
    const location = useLocation();
    const isDashboard = location.pathname === '/';
    const [orgDropdownOpen, setOrgDropdownOpen] = useState(false);
    const [userDropdownOpen, setUserDropdownOpen] = useState(false);
    const orgRef = useRef<HTMLDivElement>(null);
    const userRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        function handleClick(e: MouseEvent) {
            if (orgRef.current && !orgRef.current.contains(e.target as Node)) setOrgDropdownOpen(false);
            if (userRef.current && !userRef.current.contains(e.target as Node)) setUserDropdownOpen(false);
        }
        document.addEventListener('mousedown', handleClick);
        return () => document.removeEventListener('mousedown', handleClick);
    }, []);

    const roleBadge = (role: string) => {
        const colors: Record<string, string> = {
            owner: 'bg-violet-500/10 text-violet-400 border-violet-500/25',
            admin: 'bg-sky-500/10 text-sky-400 border-sky-500/25',
            member: 'bg-zinc-800 text-zinc-400 border-zinc-700',
        };
        return (
            <span className={`text-[10px] px-1.5 py-0.5 rounded-full border font-medium ${colors[role] || colors.member}`}>
                {role}
            </span>
        );
    };

    return (
        <nav className="border-b border-zinc-800/80 bg-[#0e0e11]">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="flex justify-between h-16 items-center">
                    <div className="flex items-center gap-3">
                        <Link to="/" className="flex items-center gap-2 hover:opacity-85 transition-opacity">
                            <img src="/logo.svg" alt="NoloLink Logo" className="w-8 h-8" />
                            <span className="text-lg font-bold bg-linear-to-r from-sky-400 to-blue-500 bg-clip-text text-transparent hidden sm:inline-block">
                                NoloLink
                            </span>
                        </Link>

                        {currentOrg && (
                            <div className="relative" ref={orgRef}>
                                <button
                                    type="button"
                                    onClick={() => setOrgDropdownOpen(!orgDropdownOpen)}
                                    className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-zinc-900 border border-zinc-800 hover:border-zinc-700 transition-colors text-sm cursor-pointer"
                                >
                                    <div className="w-5 h-5 rounded bg-linear-to-br from-sky-500 to-blue-600 flex items-center justify-center text-[10px] font-bold text-white">
                                        {currentOrg.org_name.charAt(0).toUpperCase()}
                                    </div>
                                    <span className="text-zinc-200 font-medium max-w-[120px] truncate">{currentOrg.org_name}</span>
                                    {roleBadge(currentOrg.role)}
                                    <ChevronDown className={`w-3.5 h-3.5 text-zinc-500 transition-transform ${orgDropdownOpen ? 'rotate-180' : ''}`} />
                                </button>

                                {orgDropdownOpen && (
                                    <div className="absolute top-full left-0 mt-2 w-72 bg-[#18181b] border border-zinc-800 rounded-xl shadow-2xl z-50 overflow-hidden animate-fade-in">
                                        <div className="px-3 py-2 border-b border-zinc-800">
                                            <span className="text-[10px] text-zinc-500 uppercase tracking-wider font-semibold">Switch Organization</span>
                                        </div>
                                        <div className="max-h-64 overflow-y-auto">
                                            {orgs.map((org) => (
                                                <button
                                                    key={org.org_id}
                                                    type="button"
                                                    onClick={() => {
                                                        switchOrg(org.org_id);
                                                        setOrgDropdownOpen(false);
                                                    }}
                                                    className={`w-full flex items-center gap-3 px-3 py-2.5 text-left hover:bg-zinc-800/70 transition-colors cursor-pointer ${
                                                        currentOrg?.org_id === org.org_id ? 'bg-sky-500/5 border-l-2 border-sky-500' : 'border-l-2 border-transparent'
                                                    }`}
                                                >
                                                    <div className="w-7 h-7 rounded-lg bg-linear-to-br from-sky-500 to-blue-600 flex items-center justify-center text-xs font-bold text-white shrink-0">
                                                        {org.org_name.charAt(0).toUpperCase()}
                                                    </div>
                                                    <div className="flex-1 min-w-0">
                                                        <div className="text-sm text-zinc-200 font-medium truncate">{org.org_name}</div>
                                                        <div className="text-xs text-zinc-500">{org.org_slug}</div>
                                                    </div>
                                                    {roleBadge(org.role)}
                                                    {currentOrg?.org_id === org.org_id && <Check className="w-4 h-4 text-sky-400 shrink-0" />}
                                                </button>
                                            ))}
                                        </div>
                                        {(currentOrg.role === 'owner' || currentOrg.role === 'admin') && (
                                            <div className="border-t border-zinc-800">
                                                <Link
                                                    to="/org/settings"
                                                    onClick={() => setOrgDropdownOpen(false)}
                                                    className="flex items-center gap-2 px-3 py-2.5 text-sm text-zinc-400 hover:text-white hover:bg-zinc-800/70 transition-colors"
                                                >
                                                    <Settings className="w-4 h-4" />
                                                    Org Settings
                                                </Link>
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>
                        )}
                    </div>

                    <div className="flex items-center gap-3">
                        {user?.is_superuser && (
                            <>
                                <span className="bg-amber-500/10 text-amber-400 text-xs px-2 py-0.5 rounded-full border border-amber-500/20 font-medium cursor-default hidden sm:inline-block">
                                    Superuser
                                </span>
                                <Link to="/admin" className="text-zinc-400 hover:text-white text-sm font-medium transition-colors">
                                    Admin
                                </Link>
                            </>
                        )}

                        {!isDashboard && (
                            <Link to="/" className="text-zinc-400 hover:text-white transition-colors text-sm font-medium">
                                Dashboard
                            </Link>
                        )}

                        {user && (
                            <div className="relative" ref={userRef}>
                                <button
                                    type="button"
                                    onClick={() => setUserDropdownOpen(!userDropdownOpen)}
                                    className="flex items-center gap-2 bg-zinc-900 px-3 py-1.5 rounded-full border border-zinc-800 hover:border-zinc-700 transition-colors cursor-pointer"
                                >
                                    {user.avatar_url ? (
                                        <img src={user.avatar_url} alt={user.username} className="w-6 h-6 rounded-full" />
                                    ) : (
                                        <div className="w-6 h-6 rounded-full bg-zinc-800 flex items-center justify-center text-xs text-white font-medium">
                                            {user.username?.charAt(0).toUpperCase()}
                                        </div>
                                    )}
                                    <span className="text-sm font-medium text-zinc-300 hidden sm:inline-block">{user.username}</span>
                                    <ChevronDown className={`w-3.5 h-3.5 text-zinc-500 transition-transform ${userDropdownOpen ? 'rotate-180' : ''}`} />
                                </button>

                                {userDropdownOpen && (
                                    <div className="absolute top-full right-0 mt-2 w-56 bg-[#18181b] border border-zinc-800 rounded-xl shadow-2xl z-50 overflow-hidden animate-fade-in">
                                        <div className="px-4 py-3 border-b border-zinc-800">
                                            <div className="text-sm font-medium text-zinc-100">{user.full_name || user.username}</div>
                                            <div className="text-xs text-zinc-500">{user.email}</div>
                                        </div>
                                        {currentOrg && (currentOrg.role === 'owner' || currentOrg.role === 'admin') && (
                                            <Link
                                                to="/org/settings"
                                                onClick={() => setUserDropdownOpen(false)}
                                                className="flex items-center gap-2 px-4 py-2.5 text-sm text-zinc-400 hover:text-white hover:bg-zinc-800/70 transition-colors"
                                            >
                                                <Settings className="w-4 h-4" />
                                                Org Settings
                                            </Link>
                                        )}
                                        <button
                                            type="button"
                                            onClick={() => {
                                                void logout();
                                                setUserDropdownOpen(false);
                                            }}
                                            className="w-full flex items-center gap-2 px-4 py-2.5 text-sm text-red-400 hover:text-red-300 hover:bg-red-500/10 transition-colors border-t border-zinc-800 cursor-pointer"
                                        >
                                            <LogOut className="w-4 h-4" />
                                            Sign out
                                        </button>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </nav>
    );
}
