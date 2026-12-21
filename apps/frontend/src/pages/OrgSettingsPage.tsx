import { useState, useEffect } from 'react';
import type { FormEvent } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
    fetchOrgMembers,
    fetchInvites,
    createInvite,
    revokeInvite,
    updateMemberRole,
    removeMember,
    updateOrg,
    fetchOrgDetails,
} from '../lib/api';
import type { OrgMember, OrgInvite, Organization, UtmPreset } from '../lib/api';
import { useUtmPresets } from '../hooks';
import { AppShell } from '../components/layout/AppShell';
import { Badge, Button, Skeleton, useConfirm, useToast } from '../components/ui';
import { UtmPresetsModal } from '../components/links';

const inputCls =
    'w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-2.5 text-zinc-100 text-sm focus:outline-none focus:border-sky-500/60 transition-colors';

export default function OrgSettingsPage() {
    const { token, user, currentOrg, refreshOrgs, isAuthenticated } = useAuth();
    const toast = useToast();
    const confirm = useConfirm();

    const [activeTab, setActiveTab] = useState<'general' | 'policies' | 'members' | 'invites' | 'utm'>('general');
    const [members, setMembers] = useState<OrgMember[]>([]);
    const [invites, setInvites] = useState<OrgInvite[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [fullOrg, setFullOrg] = useState<Organization | null>(null);
    const [showPresetModal, setShowPresetModal] = useState(false);

    // General tab
    const [orgName, setOrgName] = useState('');
    const [isSaving, setIsSaving] = useState(false);

    // Invite form
    const [inviteEmail, setInviteEmail] = useState('');
    const [inviteRole, setInviteRole] = useState('member');
    const [inviteLoading, setInviteLoading] = useState(false);

    // Policies tab
    const [poliSaving, setPoliSaving] = useState(false);

    const orgId = currentOrg?.org_id;
    const myRole = currentOrg?.role;
    const isOwner = myRole === 'owner';
    const isAdmin = isOwner || myRole === 'admin';

    const { presets, addPreset, editPreset, removePreset } = useUtmPresets(Boolean(isAuthenticated && orgId && isAdmin));

    useEffect(() => {
        if (isAuthenticated && orgId) {
            void loadData();
        }
    }, [isAuthenticated, token, orgId]);

    async function loadData() {
        if (!isAuthenticated || !orgId) return;
        setIsLoading(true);
        try {
            const [m, i, d] = await Promise.all([
                fetchOrgMembers(token, orgId),
                isAdmin ? fetchInvites(token, orgId) : Promise.resolve([]),
                fetchOrgDetails(token, orgId),
            ]);
            setMembers(m);
            setInvites(i);
            setFullOrg(d);
            setOrgName(d.name);
        } catch (err) {
            console.error(err);
            toast.error('Failed to load organization settings');
        } finally {
            setIsLoading(false);
        }
    }

    async function handleSaveOrg() {
        if (!isAuthenticated || !orgId || !orgName.trim()) return;
        setIsSaving(true);
        try {
            await updateOrg(token, orgId, { name: orgName.trim() });
            await refreshOrgs();
            toast.success('Organization updated');
        } catch {
            toast.error('Failed to save organization');
        } finally {
            setIsSaving(false);
        }
    }

    async function handleUpdatePolicy(field: string, value: boolean) {
        if (!isAuthenticated || !orgId || !isOwner) return;
        setPoliSaving(true);
        try {
            await updateOrg(token, orgId, { [field]: value });
            await loadData();
            toast.success('Policy updated');
        } catch {
            toast.error('Failed to update policy');
        } finally {
            setPoliSaving(false);
        }
    }

    async function handleRoleChange(userId: number, newRole: string) {
        if (!isAuthenticated || !orgId) return;

        if (newRole === 'owner') {
            const confirmed = await confirm({
                title: 'Transfer ownership?',
                description:
                    'This will demote you (and any other current owners) to Admin. This action cannot be undone once the role is changed.',
                confirmLabel: 'Transfer Ownership',
                variant: 'danger',
            });
            if (!confirmed) return;
        }

        try {
            await updateMemberRole(token, orgId, userId, newRole);
            await loadData();
            if (newRole === 'owner') {
                await refreshOrgs();
            }
            toast.success('Member role updated');
        } catch (err: any) {
            toast.error(err.message || 'Failed to update role');
        }
    }

    async function handleRemoveMember(userId: number, username: string) {
        if (!isAuthenticated || !orgId) return;
        const ok = await confirm({
            title: `Remove ${username}?`,
            description: 'They will immediately lose access to this organization.',
            confirmLabel: 'Remove',
            variant: 'danger',
        });
        if (!ok) return;
        try {
            await removeMember(token, orgId, userId);
            await loadData();
            toast.success(`Removed ${username}`);
        } catch (err: any) {
            toast.error(err.message || 'Failed to remove member');
        }
    }

    async function handleSendInvite(e: FormEvent) {
        e.preventDefault();
        if (!isAuthenticated || !orgId || !inviteEmail.trim()) return;
        setInviteLoading(true);
        try {
            await createInvite(token, orgId, inviteEmail.trim(), inviteRole);
            setInviteEmail('');
            setInviteRole('member');
            toast.success('Invite created');
            await loadData();
        } catch (err: any) {
            toast.error(err.message || 'Failed to send invite');
        } finally {
            setInviteLoading(false);
        }
    }

    async function handleRevokeInvite(inviteId: number) {
        if (!isAuthenticated || !orgId) return;
        const ok = await confirm({
            title: 'Revoke invite?',
            description: 'The invite token will no longer be usable.',
            confirmLabel: 'Revoke',
            variant: 'danger',
        });
        if (!ok) return;
        try {
            await revokeInvite(token, orgId, inviteId);
            await loadData();
            toast.success('Invite revoked');
        } catch {
            toast.error('Failed to revoke invite');
        }
    }

    async function handleDeletePreset(preset: UtmPreset) {
        const ok = await confirm({
            title: `Delete "${preset.name}"?`,
            confirmLabel: 'Delete',
            variant: 'danger',
        });
        if (!ok) return;
        try {
            await removePreset(preset.id);
            toast.success('UTM preset deleted');
        } catch (err: any) {
            toast.error(err?.message || 'Failed to delete preset');
        }
    }

    if (!currentOrg || !isAdmin) {
        return (
            <AppShell title="Organization Settings">
                <div className="max-w-md mx-auto py-16 text-center">
                    <h2 className="text-xl font-bold mb-2">Access Denied</h2>
                    <p className="text-sm text-zinc-400">You need admin or owner access to manage this organization.</p>
                </div>
            </AppShell>
        );
    }

    const tabs = [
        { id: 'general' as const, label: 'General' },
        { id: 'policies' as const, label: 'Policies' },
        { id: 'members' as const, label: `Members (${members.length})` },
        { id: 'invites' as const, label: `Invites (${invites.length})` },
        { id: 'utm' as const, label: `UTM Presets (${presets.length})` },
    ];

    return (
        <AppShell
            title="Organization Settings"
            subtitle={`${currentOrg.org_name} • ${currentOrg.org_slug}`}
        >
            {/* Tabs */}
            <div className="flex gap-1 mb-6 bg-[#121215] p-1 rounded-xl border border-zinc-800 w-fit max-w-full overflow-x-auto">
                {tabs.map((tab) => (
                    <button
                        key={tab.id}
                        type="button"
                        onClick={() => setActiveTab(tab.id)}
                        className={`px-3.5 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                            activeTab === tab.id
                                ? 'bg-sky-500/15 text-sky-400 border border-sky-500/25'
                                : 'text-zinc-400 hover:text-zinc-200 border border-transparent'
                        }`}
                    >
                        {tab.label}
                    </button>
                ))}
            </div>

            {isLoading ? (
                <div className="bg-[#121215] rounded-2xl border border-zinc-800 p-6 space-y-4">
                    <Skeleton className="h-5 w-40" />
                    <Skeleton className="h-10 w-80 max-w-full" />
                    <Skeleton className="h-10 w-80 max-w-full" />
                </div>
            ) : (
                <>
                    {/* General */}
                    {activeTab === 'general' && (
                        <div className="bg-[#121215] rounded-2xl border border-zinc-800 p-6">
                            <h2 className="text-sm font-semibold text-zinc-200 mb-5">General Information</h2>
                            <div className="space-y-4 max-w-md">
                                <div>
                                    <label className="block text-xs font-medium text-zinc-400 mb-1.5">Organization Name</label>
                                    <input
                                        type="text"
                                        value={orgName}
                                        onChange={(e) => setOrgName(e.target.value)}
                                        className={inputCls}
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-medium text-zinc-400 mb-1.5">Slug</label>
                                    <div className="text-sm font-mono text-zinc-300 bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-2.5">
                                        {currentOrg.org_slug}
                                    </div>
                                </div>
                                <div>
                                    <label className="block text-xs font-medium text-zinc-400 mb-1.5">Your Role</label>
                                    <div className="text-sm text-zinc-300 bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-2.5 capitalize">
                                        {currentOrg.role}
                                    </div>
                                </div>
                                <div className="pt-2">
                                    <Button onClick={() => void handleSaveOrg()} loading={isSaving}>
                                        Save Changes
                                    </Button>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Policies */}
                    {activeTab === 'policies' && fullOrg && (
                        <div className="bg-[#121215] rounded-2xl border border-zinc-800 p-6">
                            <h2 className="text-sm font-semibold text-zinc-200 mb-1">Member Policies</h2>
                            <p className="text-xs text-zinc-500 mb-6 max-w-lg">
                                Configure how members interact with organization data. Only owners can modify these settings.
                            </p>

                            <div className="space-y-3 max-w-2xl">
                                {[
                                    {
                                        key: 'is_link_privacy_enabled' as const,
                                        title: 'Link Privacy',
                                        desc: 'When enabled, members only see the links they created.',
                                    },
                                    {
                                        key: 'allow_member_delete' as const,
                                        title: 'Allow Member Deletion',
                                        desc: 'When disabled, regular members cannot delete their own links or presets.',
                                    },
                                    {
                                        key: 'allow_member_edit' as const,
                                        title: 'Allow Member Editing',
                                        desc: 'When disabled, regular members cannot edit their own links or presets.',
                                    },
                                ].map((policy) => {
                                    const enabled = fullOrg[policy.key];
                                    return (
                                        <div
                                            key={policy.key}
                                            className="flex items-center justify-between gap-4 p-4 bg-zinc-950 rounded-xl border border-zinc-800"
                                        >
                                            <div>
                                                <div className="text-sm font-medium text-zinc-100">{policy.title}</div>
                                                <p className="text-xs text-zinc-500 mt-0.5">{policy.desc}</p>
                                            </div>
                                            <button
                                                type="button"
                                                onClick={() => void handleUpdatePolicy(policy.key, !enabled)}
                                                disabled={!isOwner || poliSaving}
                                                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors disabled:opacity-50 ${
                                                    enabled ? 'bg-sky-500' : 'bg-zinc-700'
                                                }`}
                                            >
                                                <span
                                                    className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-xs transition-transform ${
                                                        enabled ? 'translate-x-5' : 'translate-x-0'
                                                    }`}
                                                />
                                            </button>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    )}

                    {/* Members */}
                    {activeTab === 'members' && (
                        <div className="bg-[#121215] rounded-2xl border border-zinc-800 overflow-hidden">
                            <div className="px-6 py-4 border-b border-zinc-800/80">
                                <h2 className="text-sm font-semibold text-zinc-200">Members</h2>
                            </div>
                            <div className="divide-y divide-zinc-800/70">
                                {members.map((member) => (
                                    <div key={member.id} className="px-6 py-4 flex items-center justify-between gap-4 hover:bg-zinc-900/50 transition-colors">
                                        <div className="flex items-center gap-3 min-w-0">
                                            {member.avatar_url ? (
                                                <img src={member.avatar_url} alt="" className="w-9 h-9 rounded-full border border-zinc-700 shrink-0" />
                                            ) : (
                                                <div className="w-9 h-9 rounded-full bg-zinc-800 border border-zinc-700 flex items-center justify-center text-xs text-zinc-200 font-semibold shrink-0">
                                                    {(member.username || member.email || '?').charAt(0).toUpperCase()}
                                                </div>
                                            )}
                                            <div className="min-w-0">
                                                <div className="text-sm font-medium text-zinc-100 truncate">
                                                    {member.full_name || member.username}
                                                </div>
                                                <div className="text-xs text-zinc-500 truncate">{member.email}</div>
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-2 shrink-0">
                                            {isOwner && member.role !== 'owner' && member.user_id !== user?.id ? (
                                                <select
                                                    value={member.role}
                                                    onChange={(e) => void handleRoleChange(member.user_id, e.target.value)}
                                                    className="bg-zinc-950 border border-zinc-800 rounded-lg px-2.5 py-1 text-xs text-zinc-200 focus:outline-none"
                                                >
                                                    <option value="member">Member</option>
                                                    <option value="admin">Admin</option>
                                                    <option value="owner">Owner</option>
                                                </select>
                                            ) : (
                                                <Badge
                                                    variant={
                                                        member.role === 'owner'
                                                            ? 'purple'
                                                            : member.role === 'admin'
                                                                ? 'brand'
                                                                : 'default'
                                                    }
                                                    className="capitalize"
                                                >
                                                    {member.role}
                                                </Badge>
                                            )}
                                            {isOwner && member.role !== 'owner' && member.user_id !== user?.id && (
                                                <Button
                                                    variant="danger"
                                                    size="xs"
                                                    onClick={() => void handleRemoveMember(member.user_id, member.username || member.email || 'this user')}
                                                >
                                                    Remove
                                                </Button>
                                            )}
                                        </div>
                                    </div>
                                ))}
                                {members.length === 0 && (
                                    <div className="p-8 text-center text-zinc-500 text-sm">No members found</div>
                                )}
                            </div>
                        </div>
                    )}

                    {/* Invites */}
                    {activeTab === 'invites' && (
                        <div className="space-y-5">
                            <div className="bg-[#121215] rounded-2xl border border-zinc-800 p-6">
                                <h2 className="text-sm font-semibold text-zinc-200 mb-4">Send Invite</h2>
                                <form onSubmit={handleSendInvite} className="flex flex-wrap gap-3 items-end">
                                    <div className="flex-1 min-w-[200px]">
                                        <label className="block text-[10px] text-zinc-500 uppercase tracking-wider mb-1">Email</label>
                                        <input
                                            type="email"
                                            value={inviteEmail}
                                            onChange={(e) => setInviteEmail(e.target.value)}
                                            placeholder="user@example.com"
                                            className={inputCls}
                                            required
                                        />
                                    </div>
                                    <div className="w-32">
                                        <label className="block text-[10px] text-zinc-500 uppercase tracking-wider mb-1">Role</label>
                                        <select
                                            value={inviteRole}
                                            onChange={(e) => setInviteRole(e.target.value)}
                                            className={inputCls}
                                        >
                                            <option value="member">Member</option>
                                            <option value="admin">Admin</option>
                                            <option value="owner">Owner</option>
                                        </select>
                                    </div>
                                    <Button type="submit" loading={inviteLoading} size="lg">
                                        Send Invite
                                    </Button>
                                </form>
                            </div>

                            <div className="bg-[#121215] rounded-2xl border border-zinc-800 overflow-hidden">
                                <div className="px-6 py-4 border-b border-zinc-800/80">
                                    <h2 className="text-sm font-semibold text-zinc-200">Pending Invites</h2>
                                </div>
                                <div className="divide-y divide-zinc-800/70">
                                    {invites.map((invite) => (
                                        <div key={invite.id} className="px-6 py-4 flex items-center justify-between gap-4 hover:bg-zinc-900/50">
                                            <div>
                                                <div className="text-sm font-medium text-zinc-100">{invite.email}</div>
                                                <div className="text-xs text-zinc-500">
                                                    Role: <span className="capitalize">{invite.role}</span>
                                                    {invite.expires_at && ` • Expires ${new Date(invite.expires_at).toLocaleDateString()}`}
                                                </div>
                                            </div>
                                            <Button variant="danger" size="xs" onClick={() => void handleRevokeInvite(invite.id)}>
                                                Revoke
                                            </Button>
                                        </div>
                                    ))}
                                    {invites.length === 0 && (
                                        <div className="p-8 text-center text-zinc-500 text-sm">No pending invites</div>
                                    )}
                                </div>
                            </div>
                        </div>
                    )}

                    {/* UTM Presets */}
                    {activeTab === 'utm' && (
                        <div className="bg-[#121215] rounded-2xl border border-zinc-800 overflow-hidden">
                            <div className="px-6 py-4 border-b border-zinc-800/80 flex items-center justify-between gap-4">
                                <div>
                                    <h2 className="text-sm font-semibold text-zinc-200">Org UTM Presets</h2>
                                    <p className="text-xs text-zinc-500 mt-0.5">Shared templates available when creating or editing links.</p>
                                </div>
                                <Button size="sm" icon={<Plus className="w-3.5 h-3.5" />} onClick={() => setShowPresetModal(true)}>
                                    Manage Presets
                                </Button>
                            </div>
                            <div className="divide-y divide-zinc-800/70">
                                {presets.length === 0 ? (
                                    <div className="p-8 text-center text-zinc-500 text-sm">No saved UTM presets yet.</div>
                                ) : (
                                    presets.map((p) => (
                                        <div key={p.id} className="px-6 py-3.5 flex items-center justify-between gap-4 hover:bg-zinc-900/50">
                                            <div className="min-w-0 space-y-1">
                                                <div className="text-sm font-medium text-zinc-100">{p.name}</div>
                                                <div className="flex flex-wrap gap-1">
                                                    {p.utm_source && <Badge variant="brand" size="xs">src: {p.utm_source}</Badge>}
                                                    {p.utm_medium && <Badge variant="default" size="xs">med: {p.utm_medium}</Badge>}
                                                    {p.utm_campaign && <Badge variant="purple" size="xs">cmp: {p.utm_campaign}</Badge>}
                                                    {p.utm_term && <Badge variant="default" size="xs">trm: {p.utm_term}</Badge>}
                                                    {p.utm_content && <Badge variant="default" size="xs">cnt: {p.utm_content}</Badge>}
                                                </div>
                                            </div>
                                            <div className="flex items-center gap-1">
                                                <button
                                                    type="button"
                                                    onClick={() => setShowPresetModal(true)}
                                                    aria-label={`Edit ${p.name}`}
                                                    className="p-1.5 rounded-lg text-zinc-500 hover:text-sky-400 hover:bg-sky-500/10 cursor-pointer"
                                                >
                                                    <Pencil className="w-3.5 h-3.5" />
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => void handleDeletePreset(p)}
                                                    aria-label={`Delete ${p.name}`}
                                                    className="p-1.5 rounded-lg text-zinc-500 hover:text-red-400 hover:bg-red-500/10 cursor-pointer"
                                                >
                                                    <Trash2 className="w-3.5 h-3.5" />
                                                </button>
                                            </div>
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>
                    )}
                </>
            )}

            <UtmPresetsModal
                open={showPresetModal}
                presets={presets}
                onClose={() => setShowPresetModal(false)}
                onCreate={addPreset}
                onUpdate={editPreset}
                onDelete={removePreset}
            />
        </AppShell>
    );
}
