import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
    BarChart3,
    Check,
    ChevronDown,
    FolderKanban,
    History,
    Link2,
    LogOut,
    Menu,
    PanelLeftClose,
    PanelLeftOpen,
    Search,
    Settings,
    Shield,
    X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useKeyboardShortcut } from '../../hooks/useKeyboardShortcut';
import { CommandPalette } from './CommandPalette';

interface AppShellProps {
    title?: string;
    subtitle?: string;
    actions?: ReactNode;
    onQuickCreate?: () => void;
    children: ReactNode;
}

const SIDEBAR_STORAGE_KEY = 'nololink_sidebar_collapsed';

export function AppShell({ title, subtitle, actions, onQuickCreate, children }: AppShellProps) {
    const { user, orgs, currentOrg, switchOrg, logout } = useAuth();
    const location = useLocation();

    const [collapsed, setCollapsed] = useState(() => {
        try {
            return localStorage.getItem(SIDEBAR_STORAGE_KEY) === '1';
        } catch {
            return false;
        }
    });
    const [mobileOpen, setMobileOpen] = useState(false);
    const [orgDropdownOpen, setOrgDropdownOpen] = useState(false);
    const [paletteOpen, setPaletteOpen] = useState(false);
    const orgRef = useRef<HTMLDivElement>(null);

    const togglePalette = () => setPaletteOpen((prev) => !prev);
    useKeyboardShortcut('k', togglePalette, { metaOrCtrl: true });

    const toggleCollapsed = () => {
        setCollapsed((prev) => {
            const next = !prev;
            try {
                localStorage.setItem(SIDEBAR_STORAGE_KEY, next ? '1' : '0');
            } catch {
                // ignore storage errors
            }
            return next;
        });
    };

    useEffect(() => {
        const handleClick = (e: MouseEvent) => {
            if (orgRef.current && !orgRef.current.contains(e.target as Node)) {
                setOrgDropdownOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClick);
        return () => document.removeEventListener('mousedown', handleClick);
    }, []);

    useEffect(() => {
        setMobileOpen(false);
    }, [location.pathname]);

    const isAdmin = currentOrg?.role === 'owner' || currentOrg?.role === 'admin';

    const navItems = [
        { to: '/', label: 'Links', icon: Link2 },
        { to: '/campaigns', label: 'Campaigns', icon: FolderKanban },
        { to: '/analytics', label: 'Analytics', icon: BarChart3 },
        { to: '/activity', label: 'Activity', icon: History },
    ];

    const rolePillClass: Record<string, string> = {
        owner: 'bg-violet-500/10 text-violet-400 border-violet-500/25',
        admin: 'bg-sky-500/10 text-sky-400 border-sky-500/25',
        member: 'bg-zinc-800 text-zinc-400 border-zinc-700',
    };

    const isActiveRoute = (to: string) => {
        if (to === '/') return location.pathname === '/' || location.pathname.startsWith('/stats/');
        return location.pathname.startsWith(to);
    };

    const sidebarContent = (isMobile = false) => {
        const compact = collapsed && !isMobile;

        return (
            <div className="flex flex-col h-full">
                {/* Brand Header */}
                <div className={`flex items-center h-14 px-3 border-b border-zinc-800/80 ${compact ? 'justify-center' : 'justify-between'}`}>
                    <Link
                        to="/"
                        className="flex items-center gap-2.5 min-w-0 hover:opacity-90 transition-opacity"
                    >
                        <img src="/logo.svg" alt="NoloLink Logo" className="w-7 h-7 shrink-0" />
                        {!compact && (
                            <span className="text-base font-bold bg-linear-to-r from-sky-400 to-blue-500 bg-clip-text text-transparent tracking-tight truncate">
                                NoloLink
                            </span>
                        )}
                    </Link>

                    {!isMobile && !compact && (
                        <button
                            type="button"
                            onClick={toggleCollapsed}
                            title="Collapse sidebar"
                            className="p-1.5 rounded-lg text-zinc-500 hover:text-zinc-200 hover:bg-zinc-800/70 transition-colors cursor-pointer"
                        >
                            <PanelLeftClose className="w-4 h-4" />
                        </button>
                    )}

                    {isMobile && (
                        <button
                            type="button"
                            onClick={() => setMobileOpen(false)}
                            aria-label="Close navigation"
                            className="p-1.5 rounded-lg text-zinc-500 hover:text-zinc-200 hover:bg-zinc-800/70 transition-colors cursor-pointer"
                        >
                            <X className="w-4 h-4" />
                        </button>
                    )}
                </div>

                {!isMobile && compact && (
                    <div className="flex justify-center pt-2">
                        <button
                            type="button"
                            onClick={toggleCollapsed}
                            title="Expand sidebar"
                            className="p-1.5 rounded-lg text-zinc-500 hover:text-zinc-200 hover:bg-zinc-800/70 transition-colors cursor-pointer"
                        >
                            <PanelLeftOpen className="w-4 h-4" />
                        </button>
                    </div>
                )}

                {/* Org Switcher */}
                {currentOrg && (
                    <div className="px-3 pt-3" ref={isMobile ? undefined : orgRef}>
                        <div className="relative">
                            <button
                                type="button"
                                onClick={() => setOrgDropdownOpen((prev) => !prev)}
                                className={`w-full flex items-center gap-2.5 p-2 rounded-xl bg-zinc-900/90 border border-zinc-800 hover:border-zinc-700 transition-colors cursor-pointer ${compact ? 'justify-center' : ''}`}
                                title={compact ? currentOrg.org_name : undefined}
                            >
                                <div className="w-6 h-6 rounded-md bg-linear-to-br from-sky-500 to-blue-600 flex items-center justify-center text-[11px] font-bold text-white shrink-0">
                                    {currentOrg.org_name.charAt(0).toUpperCase()}
                                </div>
                                {!compact && (
                                    <>
                                        <div className="flex-1 min-w-0 text-left">
                                            <div className="text-xs font-medium text-zinc-100 truncate">
                                                {currentOrg.org_name}
                                            </div>
                                            <div className="text-[10px] text-zinc-500 capitalize">
                                                {currentOrg.role}
                                            </div>
                                        </div>
                                        <ChevronDown className={`w-3.5 h-3.5 text-zinc-500 transition-transform ${orgDropdownOpen ? 'rotate-180' : ''}`} />
                                    </>
                                )}
                            </button>

                            {orgDropdownOpen && (
                                <div className="absolute left-0 top-full mt-1.5 w-60 bg-[#18181b] border border-zinc-800 rounded-xl shadow-2xl shadow-black/70 z-50 overflow-hidden animate-fade-in">
                                    <div className="px-3 py-2 border-b border-zinc-800/80 text-[10px] uppercase tracking-wider font-semibold text-zinc-500">
                                        Organizations
                                    </div>
                                    <div className="max-h-56 overflow-y-auto py-1">
                                        {orgs.map((org) => (
                                            <button
                                                key={org.org_id}
                                                type="button"
                                                onClick={() => {
                                                    switchOrg(org.org_id);
                                                    setOrgDropdownOpen(false);
                                                }}
                                                className={`w-full flex items-center gap-2.5 px-3 py-2 text-left hover:bg-zinc-800/70 transition-colors cursor-pointer ${
                                                    currentOrg.org_id === org.org_id ? 'bg-sky-500/5' : ''
                                                }`}
                                            >
                                                <div className="w-6 h-6 rounded-md bg-linear-to-br from-sky-500 to-blue-600 flex items-center justify-center text-[11px] font-bold text-white shrink-0">
                                                    {org.org_name.charAt(0).toUpperCase()}
                                                </div>
                                                <div className="flex-1 min-w-0">
                                                    <div className="text-xs font-medium text-zinc-100 truncate">{org.org_name}</div>
                                                    <div className="text-[10px] text-zinc-500 truncate">{org.org_slug}</div>
                                                </div>
                                                <span className={`text-[10px] px-1.5 py-0.5 rounded-full border font-medium capitalize ${rolePillClass[org.role] || rolePillClass.member}`}>
                                                    {org.role}
                                                </span>
                                                {currentOrg.org_id === org.org_id && (
                                                    <Check className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                                                )}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                )}

                {/* Command Palette Trigger */}
                <div className="px-3 pt-3">
                    <button
                        type="button"
                        onClick={() => setPaletteOpen(true)}
                        title={compact ? 'Search or jump (⌘K)' : undefined}
                        className={`w-full flex items-center gap-2 px-2.5 py-2 rounded-lg bg-zinc-900/60 border border-zinc-800/90 hover:border-zinc-700 text-zinc-500 hover:text-zinc-300 text-xs transition-colors cursor-pointer ${compact ? 'justify-center' : ''}`}
                    >
                        <Search className="w-3.5 h-3.5 shrink-0" />
                        {!compact && (
                            <>
                                <span className="flex-1 text-left">Search or jump...</span>
                                <kbd className="px-1.5 py-0.5 text-[10px] font-mono bg-zinc-950 border border-zinc-800 rounded text-zinc-500">
                                    ⌘K
                                </kbd>
                            </>
                        )}
                    </button>
                </div>

                {/* Primary Navigation */}
                <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
                    {navItems.map(({ to, label, icon: Icon }) => {
                        const active = isActiveRoute(to);
                        return (
                            <Link
                                key={to}
                                to={to}
                                title={compact ? label : undefined}
                                className={`flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-sm font-medium transition-colors ${
                                    active
                                        ? 'bg-sky-500/10 text-sky-400 border border-sky-500/20'
                                        : 'text-zinc-400 hover:text-zinc-100 hover:bg-zinc-900 border border-transparent'
                                } ${compact ? 'justify-center' : ''}`}
                            >
                                <Icon className="w-4 h-4 shrink-0" />
                                {!compact && <span className="truncate">{label}</span>}
                            </Link>
                        );
                    })}

                    {(isAdmin || user?.is_superuser) && (
                        <div className="pt-4 mt-4 border-t border-zinc-800/80 space-y-1">
                            {!compact && (
                                <div className="px-2.5 pb-1 text-[10px] uppercase tracking-wider font-semibold text-zinc-600">
                                    Workspace
                                </div>
                            )}
                            {isAdmin && (
                                <Link
                                    to="/org/settings"
                                    title={compact ? 'Org Settings' : undefined}
                                    className={`flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-sm font-medium transition-colors ${
                                        location.pathname === '/org/settings'
                                            ? 'bg-sky-500/10 text-sky-400 border border-sky-500/20'
                                            : 'text-zinc-400 hover:text-zinc-100 hover:bg-zinc-900 border border-transparent'
                                    } ${compact ? 'justify-center' : ''}`}
                                >
                                    <Settings className="w-4 h-4 shrink-0" />
                                    {!compact && <span className="truncate">Org Settings</span>}
                                </Link>
                            )}
                            {user?.is_superuser && (
                                <Link
                                    to="/admin"
                                    title={compact ? 'Admin' : undefined}
                                    className={`flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-sm font-medium transition-colors ${
                                        location.pathname === '/admin'
                                            ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                                            : 'text-zinc-400 hover:text-zinc-100 hover:bg-zinc-900 border border-transparent'
                                    } ${compact ? 'justify-center' : ''}`}
                                >
                                    <Shield className="w-4 h-4 shrink-0" />
                                    {!compact && (
                                        <span className="flex-1 flex items-center justify-between truncate">
                                            <span>Admin</span>
                                            <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/20">
                                                Super
                                            </span>
                                        </span>
                                    )}
                                </Link>
                            )}
                        </div>
                    )}
                </nav>

                {/* User Footer */}
                {user && (
                    <div className="p-3 border-t border-zinc-800/80">
                        <div className={`flex items-center gap-2.5 ${compact ? 'flex-col' : ''}`}>
                            {user.avatar_url ? (
                                <img
                                    src={user.avatar_url}
                                    alt={user.username}
                                    className="w-8 h-8 rounded-full border border-zinc-700 shrink-0"
                                />
                            ) : (
                                <div className="w-8 h-8 rounded-full bg-zinc-800 border border-zinc-700 flex items-center justify-center text-xs font-semibold text-zinc-200 shrink-0">
                                    {user.username?.charAt(0).toUpperCase()}
                                </div>
                            )}
                            {!compact && (
                                <div className="flex-1 min-w-0">
                                    <div className="text-xs font-medium text-zinc-100 truncate">
                                        {user.full_name || user.username}
                                    </div>
                                    <div className="text-[10px] text-zinc-500 truncate">{user.email}</div>
                                </div>
                            )}
                            <button
                                type="button"
                                onClick={() => void logout()}
                                title="Sign out"
                                aria-label="Sign out"
                                className="p-1.5 rounded-lg text-zinc-500 hover:text-red-400 hover:bg-red-500/10 transition-colors cursor-pointer shrink-0"
                            >
                                <LogOut className="w-4 h-4" />
                            </button>
                        </div>
                    </div>
                )}
            </div>
        );
    };

    return (
        <div className="min-h-screen bg-[#09090b] text-zinc-100 flex">
            {/* Desktop Sidebar */}
            <aside
                className={`hidden lg:flex flex-col shrink-0 sticky top-0 h-screen bg-[#0e0e11] border-r border-zinc-800/80 transition-[width] duration-200 ${
                    collapsed ? 'w-16' : 'w-60'
                }`}
            >
                {sidebarContent(false)}
            </aside>

            {/* Mobile Drawer Sidebar */}
            {mobileOpen && (
                <div
                    className="fixed inset-0 z-40 lg:hidden bg-black/70 backdrop-blur-xs"
                    onMouseDown={(e) => {
                        if (e.target === e.currentTarget) setMobileOpen(false);
                    }}
                >
                    <aside className="w-64 h-full bg-[#0e0e11] border-r border-zinc-800">
                        {sidebarContent(true)}
                    </aside>
                </div>
            )}

            {/* Main Content */}
            <div className="flex-1 min-w-0 flex flex-col">
                {/* Mobile Header */}
                <header className="lg:hidden sticky top-0 z-30 flex items-center justify-between h-14 px-4 bg-[#0e0e11]/95 backdrop-blur-xs border-b border-zinc-800/80">
                    <div className="flex items-center gap-3">
                        <button
                            type="button"
                            onClick={() => setMobileOpen(true)}
                            aria-label="Open navigation"
                            className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800/80 cursor-pointer"
                        >
                            <Menu className="w-5 h-5" />
                        </button>
                        <Link to="/" className="flex items-center gap-2">
                            <img src="/logo.svg" alt="NoloLink Logo" className="w-6 h-6" />
                            <span className="text-sm font-bold bg-linear-to-r from-sky-400 to-blue-500 bg-clip-text text-transparent">
                                NoloLink
                            </span>
                        </Link>
                    </div>
                    <button
                        type="button"
                        onClick={() => setPaletteOpen(true)}
                        aria-label="Open command palette"
                        className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800/80 cursor-pointer"
                    >
                        <Search className="w-4 h-4" />
                    </button>
                </header>

                <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8">
                    {(title || actions) && (
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                            <div className="min-w-0">
                                {title && (
                                    <h1 className="text-xl sm:text-2xl font-bold text-zinc-100 tracking-tight truncate">
                                        {title}
                                    </h1>
                                )}
                                {subtitle && <p className="text-sm text-zinc-500 mt-0.5 truncate">{subtitle}</p>}
                            </div>
                            {actions && <div className="flex items-center gap-2 shrink-0 flex-wrap">{actions}</div>}
                        </div>
                    )}
                    {children}
                </main>
            </div>

            <CommandPalette
                open={paletteOpen}
                onClose={() => setPaletteOpen(false)}
                onQuickCreate={onQuickCreate}
            />
        </div>
    );
}
