import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { BarChart3, FolderKanban, Link2, Pencil, Plus, Trash2 } from 'lucide-react';
import type { AnalyticsTimeRange, CampaignAnalyticsItem } from '../lib/api';
import { useCampaignAnalytics, useCampaigns } from '../hooks';
import { AppShell } from '../components/layout/AppShell';
import { AnalyticsControls } from '../components/analytics';
import { Button, EmptyState, Modal, StatCardSkeleton, useConfirm, useToast } from '../components/ui';

const COLOR_PRESETS = ['#38bdf8', '#2563eb', '#8b5cf6', '#ec4899', '#f59e0b', '#10b981', '#ef4444'];

export default function CampaignsPage() {
    const toast = useToast();
    const confirm = useConfirm();
    const [timeRange, setTimeRange] = useState<AnalyticsTimeRange>('30d');
    const [excludeCrawlers, setExcludeCrawlers] = useState(false);

    const { items, isInitialLoading, isRefreshing, error, reload } = useCampaignAnalytics({
        timeRange,
        excludeCrawlers,
    });
    const { addCampaign, editCampaign, removeCampaign } = useCampaigns(true);

    const [modalOpen, setModalOpen] = useState(false);
    const [editing, setEditing] = useState<CampaignAnalyticsItem | null>(null);
    const [name, setName] = useState('');
    const [color, setColor] = useState(COLOR_PRESETS[0]);
    const [saving, setSaving] = useState(false);

    const openCreate = () => {
        setEditing(null);
        setName('');
        setColor(COLOR_PRESETS[0]);
        setModalOpen(true);
    };

    const openEdit = (campaign: CampaignAnalyticsItem) => {
        setEditing(campaign);
        setName(campaign.name);
        setColor(campaign.color || COLOR_PRESETS[0]);
        setModalOpen(true);
    };

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();
        if (!name.trim()) return;
        setSaving(true);
        try {
            if (editing) {
                await editCampaign(editing.id, { name: name.trim(), color });
                toast.success('Campaign updated');
            } else {
                await addCampaign(name.trim(), color);
                toast.success('Campaign created');
            }
            setModalOpen(false);
            await reload();
        } catch (err: any) {
            toast.error(err?.message || 'Failed to save campaign');
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (campaign: CampaignAnalyticsItem) => {
        const ok = await confirm({
            title: `Delete "${campaign.name}"?`,
            description: 'Links in this campaign will NOT be deleted—only unassigned from this campaign.',
            confirmLabel: 'Delete',
            variant: 'danger',
        });
        if (!ok) return;
        try {
            await removeCampaign(campaign.id);
            toast.success('Campaign deleted');
            await reload();
        } catch (err: any) {
            toast.error(err?.message || 'Failed to delete campaign');
        }
    };

    return (
        <AppShell
            title="Campaigns"
            subtitle="Group links and compare performance across initiatives"
            actions={
                <div className="flex items-center gap-2.5 flex-wrap">
                    <AnalyticsControls
                        timeRange={timeRange}
                        onTimeRangeChange={setTimeRange}
                        excludeCrawlers={excludeCrawlers}
                        onExcludeCrawlersChange={setExcludeCrawlers}
                        isRefreshing={isRefreshing}
                    />
                    <Button size="sm" icon={<Plus className="w-3.5 h-3.5" />} onClick={openCreate}>
                        New Campaign
                    </Button>
                </div>
            }
        >
            {error && (
                <div className="mb-6 p-4 rounded-xl bg-red-500/10 border border-red-500/25 text-sm text-red-300">
                    {error}
                </div>
            )}

            {isInitialLoading ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {Array.from({ length: 6 }).map((_, i) => (
                        <StatCardSkeleton key={i} />
                    ))}
                </div>
            ) : items.length === 0 ? (
                <EmptyState
                    icon={<FolderKanban className="w-5 h-5" />}
                    title="No campaigns yet"
                    description="Create a campaign to organize related links and view rolled-up analytics."
                    action={
                        <Button size="sm" icon={<Plus className="w-3.5 h-3.5" />} onClick={openCreate}>
                            Create Campaign
                        </Button>
                    }
                />
            ) : (
                <div className={`grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 transition-opacity ${isRefreshing ? 'opacity-70' : 'opacity-100'}`}>
                    {items.map((campaign) => {
                        const swatch = campaign.color || '#38bdf8';
                        return (
                            <div
                                key={campaign.id}
                                className="bg-[#121215] border border-zinc-800 hover:border-zinc-700 rounded-2xl p-5 flex flex-col gap-4 transition-colors"
                            >
                                <div className="flex items-start justify-between gap-3">
                                    <div className="flex items-center gap-2.5 min-w-0">
                                        <span
                                            className="w-3 h-3 rounded-full shrink-0 ring-4 ring-zinc-900"
                                            style={{ backgroundColor: swatch }}
                                        />
                                        <h3 className="text-sm font-semibold text-zinc-100 truncate">
                                            {campaign.name}
                                        </h3>
                                    </div>
                                    <div className="flex items-center gap-0.5 shrink-0">
                                        <button
                                            type="button"
                                            onClick={() => openEdit(campaign)}
                                            aria-label={`Edit ${campaign.name}`}
                                            className="p-1.5 rounded-lg text-zinc-500 hover:text-sky-400 hover:bg-sky-500/10 transition-colors cursor-pointer"
                                        >
                                            <Pencil className="w-3.5 h-3.5" />
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => void handleDelete(campaign)}
                                            aria-label={`Delete ${campaign.name}`}
                                            className="p-1.5 rounded-lg text-zinc-500 hover:text-red-400 hover:bg-red-500/10 transition-colors cursor-pointer"
                                        >
                                            <Trash2 className="w-3.5 h-3.5" />
                                        </button>
                                    </div>
                                </div>

                                <div className="grid grid-cols-3 gap-2 py-3 border-y border-zinc-800/70">
                                    <div>
                                        <div className="text-lg font-bold text-zinc-100 tabular-nums">
                                            {campaign.period_clicks.toLocaleString()}
                                        </div>
                                        <div className="text-[10px] text-zinc-500 uppercase tracking-wider">Period</div>
                                    </div>
                                    <div>
                                        <div className="text-lg font-bold text-zinc-300 tabular-nums">
                                            {campaign.total_clicks.toLocaleString()}
                                        </div>
                                        <div className="text-[10px] text-zinc-500 uppercase tracking-wider">All-time</div>
                                    </div>
                                    <div>
                                        <div className="text-lg font-bold text-zinc-300 tabular-nums">
                                            {campaign.active_link_count}/{campaign.link_count}
                                        </div>
                                        <div className="text-[10px] text-zinc-500 uppercase tracking-wider">Links</div>
                                    </div>
                                </div>

                                <div className="flex items-center justify-between text-[11px] text-zinc-500">
                                    <span>
                                        {campaign.human_clicks} human · {campaign.crawler_previews} crawler
                                    </span>
                                </div>

                                <div className="grid grid-cols-2 gap-2">
                                    <RouterLink
                                        to={`/?campaign=${campaign.id}`}
                                        className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-xs font-medium text-zinc-200 transition-colors"
                                    >
                                        <Link2 className="w-3.5 h-3.5" />
                                        Links
                                    </RouterLink>
                                    <RouterLink
                                        to={`/analytics?campaign=${campaign.id}`}
                                        className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-sky-500/10 hover:bg-sky-500/20 border border-sky-500/25 text-xs font-medium text-sky-400 transition-colors"
                                    >
                                        <BarChart3 className="w-3.5 h-3.5" />
                                        Analytics
                                    </RouterLink>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}

            <Modal
                open={modalOpen}
                onClose={() => setModalOpen(false)}
                title={editing ? 'Edit Campaign' : 'New Campaign'}
                maxWidth="sm"
                footer={
                    <div className="flex items-center justify-end gap-2">
                        <Button variant="ghost" onClick={() => setModalOpen(false)}>
                            Cancel
                        </Button>
                        <Button type="submit" form="campaign-form" loading={saving} disabled={!name.trim()}>
                            {editing ? 'Save Changes' : 'Create Campaign'}
                        </Button>
                    </div>
                }
            >
                <form id="campaign-form" onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <label htmlFor="campaign-name" className="block text-xs font-medium text-zinc-400 mb-1.5">
                            Name
                        </label>
                        <input
                            id="campaign-name"
                            type="text"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            placeholder="Spring Launch"
                            required
                            className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3.5 py-2.5 text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-sky-500/60"
                        />
                    </div>
                    <div>
                        <label className="block text-xs font-medium text-zinc-400 mb-2">Color</label>
                        <div className="flex items-center gap-2 flex-wrap">
                            {COLOR_PRESETS.map((c) => (
                                <button
                                    key={c}
                                    type="button"
                                    onClick={() => setColor(c)}
                                    aria-label={`Select color ${c}`}
                                    className={`w-7 h-7 rounded-full transition-transform cursor-pointer ${
                                        color === c ? 'ring-2 ring-white ring-offset-2 ring-offset-[#121215] scale-110' : 'opacity-75 hover:opacity-100'
                                    }`}
                                    style={{ backgroundColor: c }}
                                />
                            ))}
                        </div>
                    </div>
                </form>
            </Modal>
        </AppShell>
    );
}
