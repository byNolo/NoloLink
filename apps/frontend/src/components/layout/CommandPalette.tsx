import { useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    BarChart3,
    Building2,
    Copy,
    FolderKanban,
    History,
    Link2,
    LogOut,
    Plus,
    Search,
    Settings,
    Shield,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useOptionalToast } from '../ui/Toast';

interface CommandItem {
    id: string;
    label: string;
    group: string;
    hint?: string;
    icon: ReactNode;
    keywords?: string;
    onSelect: () => void;
}

interface CommandPaletteProps {
    open: boolean;
    onClose: () => void;
    onQuickCreate?: () => void;
}

export function CommandPalette({ open, onClose, onQuickCreate }: CommandPaletteProps) {
    const navigate = useNavigate();
    const { user, orgs, currentOrg, switchOrg, logout } = useAuth();
    const toast = useOptionalToast();
    const [query, setQuery] = useState('');
    const [activeIndex, setActiveIndex] = useState(0);
    const inputRef = useRef<HTMLInputElement>(null);

    const isAdmin = currentOrg?.role === 'owner' || currentOrg?.role === 'admin';

    const commands = useMemo<CommandItem[]>(() => {
        const items: CommandItem[] = [
            {
                id: 'new-link',
                label: 'Create new link',
                group: 'Actions',
                hint: 'C',
                icon: <Plus className="w-4 h-4 text-sky-400" />,
                keywords: 'shorten add create url',
                onSelect: () => {
                    onClose();
                    if (onQuickCreate) {
                        onQuickCreate();
                    } else {
                        navigate('/?new=1');
                    }
                },
            },
            {
                id: 'copy-workspace',
                label: 'Copy workspace URL',
                group: 'Actions',
                icon: <Copy className="w-4 h-4 text-zinc-400" />,
                keywords: 'share clipboard link',
                onSelect: () => {
                    onClose();
                    void navigator.clipboard?.writeText(window.location.origin);
                    toast?.success('Workspace URL copied');
                },
            },
            {
                id: 'nav-links',
                label: 'Go to Links',
                group: 'Navigation',
                icon: <Link2 className="w-4 h-4 text-zinc-400" />,
                keywords: 'home dashboard urls',
                onSelect: () => {
                    onClose();
                    navigate('/');
                },
            },
            {
                id: 'nav-campaigns',
                label: 'Go to Campaigns',
                group: 'Navigation',
                icon: <FolderKanban className="w-4 h-4 text-zinc-400" />,
                keywords: 'folders groups projects',
                onSelect: () => {
                    onClose();
                    navigate('/campaigns');
                },
            },
            {
                id: 'nav-analytics',
                label: 'Go to Org Analytics',
                group: 'Navigation',
                icon: <BarChart3 className="w-4 h-4 text-zinc-400" />,
                keywords: 'stats metrics clicks charts',
                onSelect: () => {
                    onClose();
                    navigate('/analytics');
                },
            },
            {
                id: 'nav-activity',
                label: 'Go to Activity Log',
                group: 'Navigation',
                icon: <History className="w-4 h-4 text-zinc-400" />,
                keywords: 'audit history changes',
                onSelect: () => {
                    onClose();
                    navigate('/activity');
                },
            },
        ];

        if (isAdmin) {
            items.push({
                id: 'nav-org-settings',
                label: 'Go to Org Settings',
                group: 'Navigation',
                icon: <Settings className="w-4 h-4 text-zinc-400" />,
                keywords: 'members invites policies utm presets',
                onSelect: () => {
                    onClose();
                    navigate('/org/settings');
                },
            });
        }

        if (user?.is_superuser) {
            items.push({
                id: 'nav-admin',
                label: 'Go to Superuser Admin',
                group: 'Navigation',
                icon: <Shield className="w-4 h-4 text-amber-400" />,
                keywords: 'platform requests organizations',
                onSelect: () => {
                    onClose();
                    navigate('/admin');
                },
            });
        }

        if (orgs.length > 1) {
            orgs.forEach((org) => {
                items.push({
                    id: `switch-org-${org.org_id}`,
                    label: `Switch to org: ${org.org_name}`,
                    group: 'Organizations',
                    hint: org.org_id === currentOrg?.org_id ? 'Current' : org.role,
                    icon: <Building2 className="w-4 h-4 text-zinc-400" />,
                    keywords: `${org.org_slug} workspace switch`,
                    onSelect: () => {
                        switchOrg(org.org_id);
                        onClose();
                        toast?.info(`Switched to ${org.org_name}`);
                    },
                });
            });
        }

        items.push({
            id: 'logout',
            label: 'Sign out',
            group: 'Account',
            icon: <LogOut className="w-4 h-4 text-red-400" />,
            keywords: 'logout exit',
            onSelect: () => {
                onClose();
                void logout();
            },
        });

        return items;
    }, [isAdmin, user?.is_superuser, orgs, currentOrg?.org_id, onClose, onQuickCreate, navigate, switchOrg, logout, toast]);

    const filtered = useMemo(() => {
        const q = query.trim().toLowerCase();
        if (!q) return commands;
        return commands.filter(
            (c) =>
                c.label.toLowerCase().includes(q) ||
                c.group.toLowerCase().includes(q) ||
                (c.keywords && c.keywords.toLowerCase().includes(q))
        );
    }, [commands, query]);

    useEffect(() => {
        if (open) {
            setQuery('');
            setActiveIndex(0);
            window.setTimeout(() => inputRef.current?.focus(), 10);
        }
    }, [open]);

    useEffect(() => {
        setActiveIndex(0);
    }, [query]);

    useEffect(() => {
        if (!open) return;
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                e.preventDefault();
                onClose();
            } else if (e.key === 'ArrowDown') {
                e.preventDefault();
                setActiveIndex((prev) => (filtered.length > 0 ? (prev + 1) % filtered.length : 0));
            } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                setActiveIndex((prev) =>
                    filtered.length > 0 ? (prev - 1 + filtered.length) % filtered.length : 0
                );
            } else if (e.key === 'Enter' && filtered[activeIndex]) {
                e.preventDefault();
                filtered[activeIndex].onSelect();
            }
        };
        document.addEventListener('keydown', onKeyDown);
        return () => document.removeEventListener('keydown', onKeyDown);
    }, [open, filtered, activeIndex, onClose]);

    if (!open) return null;

    const groups = Array.from(new Set(filtered.map((item) => item.group)));

    return (
        <div
            className="fixed inset-0 z-50 flex items-start justify-center pt-[12vh] px-4 bg-black/70 backdrop-blur-xs"
            role="dialog"
            aria-modal="true"
            aria-label="Command palette"
            onMouseDown={(e) => {
                if (e.target === e.currentTarget) onClose();
            }}
        >
            <div className="w-full max-w-lg bg-[#121215] border border-zinc-800 rounded-2xl shadow-2xl shadow-black/70 overflow-hidden animate-scale-in">
                <div className="flex items-center gap-3 px-4 py-3 border-b border-zinc-800/80">
                    <Search className="w-4 h-4 text-zinc-500 shrink-0" />
                    <input
                        ref={inputRef}
                        type="text"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder="Type a command or jump to..."
                        className="flex-1 bg-transparent text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none"
                    />
                    <kbd className="px-1.5 py-0.5 text-[10px] font-mono text-zinc-500 bg-zinc-900 border border-zinc-800 rounded">
                        ESC
                    </kbd>
                </div>

                <div className="max-h-80 overflow-y-auto py-2">
                    {filtered.length === 0 ? (
                        <div className="px-4 py-8 text-center text-sm text-zinc-500">
                            No matching commands
                        </div>
                    ) : (
                        groups.map((group) => (
                            <div key={group} className="mb-1 last:mb-0">
                                <div className="px-4 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                                    {group}
                                </div>
                                {filtered
                                    .filter((item) => item.group === group)
                                    .map((item) => {
                                        const idx = filtered.indexOf(item);
                                        const isActive = idx === activeIndex;
                                        return (
                                            <button
                                                key={item.id}
                                                type="button"
                                                onMouseEnter={() => setActiveIndex(idx)}
                                                onClick={item.onSelect}
                                                className={`w-full flex items-center gap-3 px-4 py-2.5 text-sm text-left transition-colors cursor-pointer ${
                                                    isActive
                                                        ? 'bg-sky-500/10 text-zinc-100'
                                                        : 'text-zinc-300 hover:bg-zinc-900'
                                                }`}
                                            >
                                                <span className="shrink-0">{item.icon}</span>
                                                <span className="flex-1 truncate">{item.label}</span>
                                                {item.hint && (
                                                    <kbd className="px-1.5 py-0.5 text-[10px] font-mono text-zinc-500 bg-zinc-900 border border-zinc-800 rounded">
                                                        {item.hint}
                                                    </kbd>
                                                )}
                                            </button>
                                        );
                                    })}
                            </div>
                        ))
                    )}
                </div>
            </div>
        </div>
    );
}
