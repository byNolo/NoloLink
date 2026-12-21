import { useEffect, useMemo, useState } from 'react';
import { ChevronDown, History, Search } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { fetchAuditLogs } from '../lib/api';
import type { AuditLogEntry } from '../lib/api';
import { AppShell } from '../components/layout/AppShell';
import { Badge, EmptyState, Skeleton } from '../components/ui';

export default function ActivityPage() {
    const { token, isAuthenticated, currentOrg } = useAuth();
    const [logs, setLogs] = useState<AuditLogEntry[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [actionFilter, setActionFilter] = useState('');
    const [targetFilter, setTargetFilter] = useState('');
    const [searchQuery, setSearchQuery] = useState('');
    const [expandedId, setExpandedId] = useState<number | null>(null);

    const orgId = currentOrg?.org_id ?? null;

    useEffect(() => {
        if (!isAuthenticated || !orgId) return;
        let cancelled = false;
        const load = async () => {
            setIsLoading(true);
            try {
                const data = await fetchAuditLogs(token, {
                    action: actionFilter || undefined,
                    target_type: targetFilter || undefined,
                });
                if (!cancelled) setLogs(data);
            } catch (err) {
                console.error('Failed to load audit logs', err);
            } finally {
                if (!cancelled) setIsLoading(false);
            }
        };
        void load();
        return () => {
            cancelled = true;
        };
    }, [isAuthenticated, token, orgId, actionFilter, targetFilter]);

    const filteredLogs = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        if (!q) return logs;
        return logs.filter(
            (log) =>
                (log.details || '').toLowerCase().includes(q) ||
                (log.username || '').toLowerCase().includes(q) ||
                log.target_type.toLowerCase().includes(q) ||
                log.action.toLowerCase().includes(q)
        );
    }, [logs, searchQuery]);

    const actionVariant = (action: string): 'success' | 'brand' | 'danger' | 'default' => {
        if (action === 'create') return 'success';
        if (action === 'update') return 'brand';
        if (action === 'delete') return 'danger';
        return 'default';
    };

    return (
        <AppShell
            title="Activity Log"
            subtitle="Audit trail of changes across links, campaigns, and UTM presets"
        >
            <div className="space-y-4">
                <div className="flex flex-col sm:flex-row gap-2.5">
                    <div className="relative flex-1">
                        <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                            type="text"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Filter activity by alias, summary, or user..."
                            className="w-full bg-[#121215] border border-zinc-800 rounded-xl pl-9 pr-4 py-2 text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-sky-500/50"
                        />
                    </div>
                    <select
                        value={actionFilter}
                        onChange={(e) => setActionFilter(e.target.value)}
                        aria-label="Filter by action"
                        className="bg-[#121215] border border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-200 focus:outline-none focus:border-sky-500/50"
                    >
                        <option value="">All Actions</option>
                        <option value="create">Created</option>
                        <option value="update">Updated</option>
                        <option value="delete">Deleted</option>
                    </select>
                    <select
                        value={targetFilter}
                        onChange={(e) => setTargetFilter(e.target.value)}
                        aria-label="Filter by target"
                        className="bg-[#121215] border border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-200 focus:outline-none focus:border-sky-500/50"
                    >
                        <option value="">All Targets</option>
                        <option value="link">Links</option>
                        <option value="campaign">Campaigns</option>
                        <option value="utm_preset">UTM Presets</option>
                    </select>
                </div>

                {isLoading ? (
                    <div className="bg-[#121215] border border-zinc-800 rounded-2xl p-4 space-y-3">
                        {Array.from({ length: 6 }).map((_, i) => (
                            <Skeleton key={i} className="h-10 w-full" />
                        ))}
                    </div>
                ) : filteredLogs.length === 0 ? (
                    <EmptyState
                        icon={<History className="w-5 h-5" />}
                        title="No activity recorded"
                        description="Changes made to links, campaigns, and UTM presets will appear here."
                    />
                ) : (
                    <div className="bg-[#121215] border border-zinc-800 rounded-2xl overflow-hidden divide-y divide-zinc-800/70">
                        {filteredLogs.map((log) => {
                            let details: Record<string, any> = {};
                            try {
                                details = log.details ? JSON.parse(log.details) : {};
                            } catch {
                                // ignore invalid JSON
                            }
                            const isExpanded = expandedId === log.id;
                            return (
                                <div key={log.id}>
                                    <button
                                        type="button"
                                        onClick={() => setExpandedId(isExpanded ? null : log.id)}
                                        className="w-full px-4 py-3 flex items-center gap-3 hover:bg-zinc-900/60 transition-colors text-left cursor-pointer"
                                    >
                                        <Badge variant={actionVariant(log.action)} size="xs" className="w-16 justify-center">
                                            {log.action}
                                        </Badge>
                                        <div className="flex-1 min-w-0">
                                            <span className="text-sm text-zinc-100">
                                                {log.target_type === 'link' && details.short_code ? (
                                                    <span className="font-mono text-sky-400">/{details.short_code}</span>
                                                ) : details.name ? (
                                                    <span className="text-violet-300">{details.name}</span>
                                                ) : (
                                                    <span>
                                                        {log.target_type} #{log.target_id}
                                                    </span>
                                                )}
                                            </span>
                                            <span className="ml-2 text-[11px] text-zinc-600">{log.target_type.replace('_', ' ')}</span>
                                            {details.bulk_update && (
                                                <span className="ml-2 text-[10px] px-1.5 py-0.5 rounded bg-violet-500/10 text-violet-400">
                                                    bulk
                                                </span>
                                            )}
                                        </div>
                                        {log.username && (
                                            <span className="text-xs text-zinc-500 hidden sm:inline">@{log.username}</span>
                                        )}
                                        <span className="text-[11px] text-zinc-600 whitespace-nowrap hidden md:inline">
                                            {new Date(log.timestamp).toLocaleString()}
                                        </span>
                                        <ChevronDown className={`w-3.5 h-3.5 text-zinc-600 shrink-0 transition-transform ${isExpanded ? 'rotate-180' : ''}`} />
                                    </button>
                                    {isExpanded && details.summary && (
                                        <div className="px-4 pb-3 pl-[5.75rem] text-xs text-zinc-400 leading-relaxed">
                                            {details.summary}
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>
        </AppShell>
    );
}
