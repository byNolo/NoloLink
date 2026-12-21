import { useState, useEffect } from 'react';
import type { FormEvent } from 'react';
import { Building2, Link2, MousePointerClick, Users } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
    createOrg,
    fetchAccessRequests,
    fetchAllOrgs,
    respondToAccessRequest,
} from '../lib/api';
import type { OrgSummary } from '../lib/api';
import type { User } from '../context/AuthContext';
import { AppShell } from '../components/layout/AppShell';
import { KpiCard } from '../components/analytics';
import { Badge, Button, useToast } from '../components/ui';

export default function SuperAdminPage() {
    const { token, user, isAuthenticated } = useAuth();
    const toast = useToast();

    const [activeTab, setActiveTab] = useState<'orgs' | 'requests' | 'create'>('orgs');
    const [allOrgs, setAllOrgs] = useState<OrgSummary[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    const [requests, setRequests] = useState<User[]>([]);
    const [reqLoading, setReqLoading] = useState(true);

    const [newOrgName, setNewOrgName] = useState('');
    const [creating, setCreating] = useState(false);

    useEffect(() => {
        if (isAuthenticated && user?.is_superuser) {
            void loadAllOrgs();
            void loadRequests();
        }
    }, [isAuthenticated, user?.is_superuser]);

    async function loadAllOrgs() {
        setIsLoading(true);
        try {
            const data = await fetchAllOrgs(token ?? undefined);
            setAllOrgs(data);
        } catch (err) {
            console.error(err);
            toast.error('Failed to load organizations');
        } finally {
            setIsLoading(false);
        }
    }

    async function loadRequests() {
        setReqLoading(true);
        try {
            const data = await fetchAccessRequests(token);
            setRequests(data);
        } catch (err) {
            console.error(err);
        } finally {
            setReqLoading(false);
        }
    }

    async function handleAction(userId: number, action: 'approve' | 'reject') {
        try {
            await respondToAccessRequest(token, userId, action);
            setRequests((prev) => prev.filter((r) => r.id !== userId));
            toast.success(action === 'approve' ? 'User approved' : 'User rejected');
        } catch (err: any) {
            toast.error(err?.message || `Failed to ${action} request`);
        }
    }

    async function handleCreateOrg(e: FormEvent) {
        e.preventDefault();
        if (!isAuthenticated || !newOrgName.trim()) return;
        setCreating(true);
        try {
            await createOrg(token, newOrgName.trim());
            setNewOrgName('');
            toast.success('Organization created');
            await loadAllOrgs();
        } catch (err: any) {
            toast.error(err.message || 'Failed to create organization');
        } finally {
            setCreating(false);
        }
    }

    if (!user?.is_superuser) {
        return (
            <AppShell title="Admin">
                <div className="max-w-md mx-auto py-16 text-center">
                    <h2 className="text-xl font-bold mb-2">Access Denied</h2>
                    <p className="text-sm text-zinc-400">Superuser access required.</p>
                </div>
            </AppShell>
        );
    }

    const tabs = [
        { id: 'orgs' as const, label: `Organizations (${allOrgs.length})` },
        { id: 'requests' as const, label: `Access Requests (${requests.length})` },
        { id: 'create' as const, label: 'Create Org' },
    ];

    const totalLinks = allOrgs.reduce((s, o) => s + o.link_count, 0);
    const totalClicks = allOrgs.reduce((s, o) => s + o.total_clicks, 0);
    const totalMembers = allOrgs.reduce((s, o) => s + o.member_count, 0);

    return (
        <AppShell title="Admin Dashboard" subtitle="Manage all organizations and platform access requests">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                <KpiCard label="Organizations" value={allOrgs.length} icon={<Building2 className="w-4 h-4" />} accent="sky" />
                <KpiCard label="Total Members" value={totalMembers} icon={<Users className="w-4 h-4" />} accent="violet" />
                <KpiCard label="Total Links" value={totalLinks} icon={<Link2 className="w-4 h-4" />} accent="emerald" />
                <KpiCard label="Total Clicks" value={totalClicks.toLocaleString()} icon={<MousePointerClick className="w-4 h-4" />} accent="amber" />
            </div>

            <div className="flex gap-1 mb-5 bg-[#121215] p-1 rounded-xl border border-zinc-800 w-fit">
                {tabs.map((tab) => (
                    <button
                        key={tab.id}
                        type="button"
                        onClick={() => setActiveTab(tab.id)}
                        className={`px-3.5 py-1.5 text-xs font-medium rounded-lg transition-colors cursor-pointer ${
                            activeTab === tab.id
                                ? 'bg-sky-500/15 text-sky-400 border border-sky-500/25'
                                : 'text-zinc-400 hover:text-zinc-200 border border-transparent'
                        }`}
                    >
                        {tab.label}
                    </button>
                ))}
            </div>

            {activeTab === 'orgs' && (
                <div className="bg-[#121215] rounded-2xl border border-zinc-800 overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full">
                            <thead>
                                <tr className="border-b border-zinc-800/80 text-left">
                                    <th className="px-6 py-3.5 text-[11px] text-zinc-500 uppercase tracking-wider font-medium">Organization</th>
                                    <th className="px-6 py-3.5 text-[11px] text-zinc-500 uppercase tracking-wider font-medium">Plan</th>
                                    <th className="px-6 py-3.5 text-[11px] text-zinc-500 uppercase tracking-wider font-medium text-right">Members</th>
                                    <th className="px-6 py-3.5 text-[11px] text-zinc-500 uppercase tracking-wider font-medium text-right">Links</th>
                                    <th className="px-6 py-3.5 text-[11px] text-zinc-500 uppercase tracking-wider font-medium text-right">Clicks</th>
                                    <th className="px-6 py-3.5 text-[11px] text-zinc-500 uppercase tracking-wider font-medium">Created</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-zinc-800/70">
                                {isLoading ? (
                                    <tr>
                                        <td colSpan={6} className="px-6 py-8 text-center text-sm text-zinc-500">Loading...</td>
                                    </tr>
                                ) : allOrgs.length === 0 ? (
                                    <tr>
                                        <td colSpan={6} className="px-6 py-8 text-center text-sm text-zinc-500">No organizations yet</td>
                                    </tr>
                                ) : (
                                    allOrgs.map((org) => (
                                        <tr key={org.id} className="hover:bg-zinc-900/50 transition-colors">
                                            <td className="px-6 py-4">
                                                <div className="flex items-center gap-3">
                                                    <div className="w-8 h-8 rounded-lg bg-linear-to-br from-sky-500 to-blue-600 flex items-center justify-center text-xs font-bold text-white">
                                                        {org.name.charAt(0).toUpperCase()}
                                                    </div>
                                                    <div>
                                                        <div className="text-sm font-medium text-zinc-100">{org.name}</div>
                                                        <div className="text-xs text-zinc-500">{org.slug}</div>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-6 py-4">
                                                <Badge
                                                    variant={
                                                        org.plan === 'enterprise' ? 'amber' : org.plan === 'pro' ? 'brand' : 'default'
                                                    }
                                                    className="capitalize"
                                                >
                                                    {org.plan}
                                                </Badge>
                                            </td>
                                            <td className="px-6 py-4 text-sm text-zinc-300 text-right tabular-nums">{org.member_count}</td>
                                            <td className="px-6 py-4 text-sm text-zinc-300 text-right tabular-nums">{org.link_count}</td>
                                            <td className="px-6 py-4 text-sm text-zinc-300 text-right tabular-nums">{org.total_clicks.toLocaleString()}</td>
                                            <td className="px-6 py-4 text-xs text-zinc-500">
                                                {org.created_at ? new Date(org.created_at).toLocaleDateString() : '—'}
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {activeTab === 'requests' && (
                <div className="bg-[#121215] rounded-2xl border border-zinc-800 overflow-hidden">
                    <div className="px-6 py-4 border-b border-zinc-800/80">
                        <h2 className="text-sm font-semibold text-zinc-200">Pending Access Requests</h2>
                    </div>
                    {reqLoading ? (
                        <div className="p-8 text-center text-sm text-zinc-500">Loading...</div>
                    ) : requests.length === 0 ? (
                        <div className="p-8 text-center text-sm text-zinc-500">No pending requests</div>
                    ) : (
                        <div className="divide-y divide-zinc-800/70">
                            {requests.map((req) => (
                                <div key={req.id} className="px-6 py-4 flex items-center justify-between gap-4 hover:bg-zinc-900/50">
                                    <div className="flex items-center gap-3 min-w-0">
                                        {req.avatar_url ? (
                                            <img src={req.avatar_url} alt="" className="w-9 h-9 rounded-full border border-zinc-700" />
                                        ) : (
                                            <div className="w-9 h-9 rounded-full bg-zinc-800 border border-zinc-700 flex items-center justify-center text-zinc-200 font-semibold text-xs">
                                                {req.username.charAt(0).toUpperCase()}
                                            </div>
                                        )}
                                        <div className="min-w-0">
                                            <div className="text-sm font-medium text-zinc-100 truncate">{req.full_name || req.username}</div>
                                            <div className="text-xs text-zinc-500 truncate">@{req.username} • {req.email}</div>
                                        </div>
                                    </div>
                                    <div className="flex gap-2 shrink-0">
                                        <Button variant="danger" size="xs" onClick={() => void handleAction(req.id, 'reject')}>
                                            Reject
                                        </Button>
                                        <Button size="xs" onClick={() => void handleAction(req.id, 'approve')}>
                                            Approve
                                        </Button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )}

            {activeTab === 'create' && (
                <div className="bg-[#121215] rounded-2xl border border-zinc-800 p-6 max-w-lg">
                    <h2 className="text-sm font-semibold text-zinc-200 mb-1">Create Organization</h2>
                    <p className="text-xs text-zinc-500 mb-5">Create a new organization. You will be assigned as the owner.</p>
                    <form onSubmit={handleCreateOrg} className="space-y-4">
                        <div>
                            <label className="block text-xs font-medium text-zinc-400 mb-1.5">Organization Name</label>
                            <input
                                type="text"
                                value={newOrgName}
                                onChange={(e) => setNewOrgName(e.target.value)}
                                placeholder="Acme Corp"
                                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-2.5 text-zinc-100 text-sm focus:outline-none focus:border-sky-500/60"
                                required
                            />
                        </div>
                        <Button type="submit" loading={creating}>
                            Create Organization
                        </Button>
                    </form>
                </div>
            )}
        </AppShell>
    );
}
