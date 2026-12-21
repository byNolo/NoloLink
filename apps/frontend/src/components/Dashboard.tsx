import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Link2, Lock, Plus, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
    createLink,
    createLinksBulk,
    deleteLink,
    exportLinksCSV,
    importLinksCSV,
    requestUserAccess,
    updateLink,
    updateLinksBulk,
} from '../lib/api';
import type {
    CreateLinkData,
    ImportResult,
    Link,
    LinkSortBy,
    UpdateLinkData,
} from '../lib/api';
import { buildShortUrl } from '../lib/urls';
import {
    useCampaigns,
    useCopyToClipboard,
    useKeyboardShortcut,
    useLinks,
    useUtmPresets,
} from '../hooks';
import { AppShell } from './layout/AppShell';
import {
    Button,
    EmptyState,
    LinkRowSkeleton,
    useConfirm,
    useToast,
} from './ui';
import {
    BulkActionBar,
    BulkCreateModal,
    BulkEditModal,
    LinkFormDrawer,
    LinkRow,
    LinksToolbar,
    PaginationBar,
    QrCodeModal,
    QuickShortenBar,
    UtmPresetsModal,
} from './links';

export default function Dashboard() {
    const { token, user, refreshProfile, isAuthenticated } = useAuth();
    const toast = useToast();
    const confirm = useConfirm();
    const { copiedKey, copy } = useCopyToClipboard();
    const [searchParams, setSearchParams] = useSearchParams();

    const isApproved = Boolean(user?.is_approved || user?.is_superuser);

    // Filters, sorting, pagination
    const [search, setSearch] = useState('');
    const [sortBy, setSortBy] = useState<LinkSortBy>('newest');
    const [statusFilter, setStatusFilter] = useState<boolean | null>(null);
    const [campaignFilterId, setCampaignFilterId] = useState<number | null>(() => {
        const param = searchParams.get('campaign');
        return param ? Number(param) || null : null;
    });
    const [selectedTag, setSelectedTag] = useState<string | null>(null);
    const [protectedOnly, setProtectedOnly] = useState(false);
    const [hasExpiry, setHasExpiry] = useState(false);
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(25);

    // UI state
    const [drawerOpen, setDrawerOpen] = useState(false);
    const [drawerMode, setDrawerMode] = useState<'create' | 'edit'>('create');
    const [drawerPrefillUrl, setDrawerPrefillUrl] = useState('');
    const [editingLink, setEditingLink] = useState<Link | null>(null);
    const [qrLink, setQrLink] = useState<Link | null>(null);
    const [showBulkCreate, setShowBulkCreate] = useState(false);
    const [showBulkEdit, setShowBulkEdit] = useState(false);
    const [showUtmPresets, setShowUtmPresets] = useState(false);
    const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());

    const [isQuickCreating, setIsQuickCreating] = useState(false);
    const [isExporting, setIsExporting] = useState(false);
    const [isImporting, setIsImporting] = useState(false);
    const [importResult, setImportResult] = useState<ImportResult | null>(null);
    const [isRequesting, setIsRequesting] = useState(false);

    // Data hooks
    const {
        links,
        total,
        tags,
        isInitialLoading,
        isRefreshing,
        error,
        reload,
    } = useLinks({
        search,
        campaignId: campaignFilterId,
        isActive: statusFilter,
        tag: selectedTag,
        protectedOnly,
        hasExpiry,
        sortBy,
        page,
        pageSize,
        enabled: isApproved,
    });

    const { campaigns } = useCampaigns(isApproved);
    const {
        presets: utmPresets,
        addPreset,
        editPreset,
        removePreset,
    } = useUtmPresets(isApproved);

    const campaignMap = useMemo(
        () => new Map(campaigns.map((c) => [c.id, c])),
        [campaigns]
    );

    const openCreateDrawer = useCallback((prefillUrl = '') => {
        setDrawerMode('create');
        setEditingLink(null);
        setDrawerPrefillUrl(prefillUrl);
        setDrawerOpen(true);
    }, []);

    // Keyboard shortcut: C opens New Link drawer
    useKeyboardShortcut('c', () => openCreateDrawer(''), { enabled: isApproved && !drawerOpen });

    // Handle ?new=1 or ?campaign= query params
    useEffect(() => {
        const campaignParam = searchParams.get('campaign');
        if (campaignParam) {
            const parsed = Number(campaignParam);
            if (Number.isFinite(parsed)) {
                setCampaignFilterId(parsed);
                setPage(1);
            }
        }
        if (searchParams.get('new') === '1' && isApproved) {
            openCreateDrawer('');
            const next = new URLSearchParams(searchParams);
            next.delete('new');
            setSearchParams(next, { replace: true });
        }
    }, [searchParams, isApproved, openCreateDrawer, setSearchParams]);

    // Filter setters reset pagination
    const updateSearch = (val: string) => {
        setSearch(val);
        setPage(1);
    };
    const updateSort = (val: LinkSortBy) => {
        setSortBy(val);
        setPage(1);
    };
    const updateStatus = (val: boolean | null) => {
        setStatusFilter(val);
        setPage(1);
    };
    const updateCampaign = (val: number | null) => {
        setCampaignFilterId(val);
        setPage(1);
    };
    const updateTag = (val: string | null) => {
        setSelectedTag(val);
        setPage(1);
    };
    const updateProtectedOnly = (val: boolean) => {
        setProtectedOnly(val);
        setPage(1);
    };
    const updateHasExpiry = (val: boolean) => {
        setHasExpiry(val);
        setPage(1);
    };
    const updatePageSize = (size: number) => {
        setPageSize(size);
        setPage(1);
    };

    // Actions
    const handleQuickShorten = async (url: string): Promise<boolean> => {
        setIsQuickCreating(true);
        try {
            const created = await createLink(token, url, undefined, {
                campaign_id: campaignFilterId ?? undefined,
                redirect_type: 302,
            });
            await copy(buildShortUrl(created.short_code), `link-${created.id}`);
            toast.success(`Created & copied /${created.short_code}`);
            await reload();
            return true;
        } catch (err: any) {
            toast.error(err?.message || 'Failed to shorten URL');
            return false;
        } finally {
            setIsQuickCreating(false);
        }
    };

    const handleCreateLink = async (
        originalUrl: string,
        shortCode: string | undefined,
        extra: CreateLinkData
    ) => {
        const created = await createLink(token, originalUrl, shortCode, extra);
        await copy(buildShortUrl(created.short_code), `link-${created.id}`);
        toast.success(`Created & copied /${created.short_code}`);
        await reload();
    };

    const handleUpdateLink = async (linkId: number, data: UpdateLinkData) => {
        const updated = await updateLink(token, linkId, data);
        toast.success(`Updated /${updated.short_code}`);
        await reload();
    };

    const handleDeleteLink = async (link: Link) => {
        const ok = await confirm({
            title: `Delete /${link.short_code}?`,
            description: 'This link will stop redirecting immediately. This action removes it from your dashboard.',
            confirmLabel: 'Delete',
            variant: 'danger',
        });
        if (!ok) return;
        try {
            await deleteLink(token, link.id);
            setSelectedIds((prev) => {
                const next = new Set(prev);
                next.delete(link.id);
                return next;
            });
            toast.success(`Deleted /${link.short_code}`);
            await reload();
        } catch (err: any) {
            toast.error(err?.message || 'Failed to delete link');
        }
    };

    const handleBulkCreate = async (urls: string[], campaignId?: number) => {
        try {
            await createLinksBulk(
                token,
                urls.map((original_url) => ({
                    original_url,
                    campaign_id: campaignId,
                    redirect_type: 302,
                })) as CreateLinkData[]
            );
            toast.success(`Created ${urls.length} short links`);
            await reload();
        } catch (err: any) {
            toast.error(err?.message || 'Failed to create bulk links');
            throw err;
        }
    };

    const handleBulkEdit = async (data: Partial<UpdateLinkData>) => {
        await updateLinksBulk(token, Array.from(selectedIds), data);
        toast.success(`Updated ${selectedIds.size} links`);
        setSelectedIds(new Set());
        await reload();
    };

    const handleExportCsv = async () => {
        setIsExporting(true);
        try {
            await exportLinksCSV(token);
            toast.success('Exported links to CSV');
        } catch (err: any) {
            toast.error(err?.message || 'Failed to export CSV');
        } finally {
            setIsExporting(false);
        }
    };

    const handleImportCsv = async (file: File) => {
        setIsImporting(true);
        setImportResult(null);
        try {
            const result = await importLinksCSV(token, file);
            setImportResult(result);
            toast.success(`Imported ${result.created} links`);
            await reload();
        } catch (err: any) {
            toast.error(err?.message || 'Failed to import CSV');
        } finally {
            setIsImporting(false);
        }
    };

    const handleRequestAccess = async () => {
        if (!isAuthenticated) return;
        setIsRequesting(true);
        try {
            await requestUserAccess(token);
            await refreshProfile();
            toast.success('Access request submitted');
        } catch (err: any) {
            toast.error(err?.message || 'Failed to submit access request');
        } finally {
            setIsRequesting(false);
        }
    };

    const toggleSelect = (id: number) => {
        setSelectedIds((prev) => {
            const next = new Set(prev);
            if (next.has(id)) next.delete(id);
            else next.add(id);
            return next;
        });
    };

    const allSelected = links.length > 0 && links.every((l) => selectedIds.has(l.id));
    const toggleSelectAll = () => {
        if (allSelected) {
            setSelectedIds(new Set());
        } else {
            setSelectedIds(new Set(links.map((l) => l.id)));
        }
    };

    // Unapproved user gate
    if (user && !isApproved) {
        return (
            <AppShell>
                <div className="max-w-md mx-auto my-16 bg-[#121215] rounded-2xl border border-zinc-800 p-8 text-center">
                    <div className="w-14 h-14 bg-zinc-900 border border-zinc-800 rounded-2xl flex items-center justify-center mx-auto mb-5">
                        <Lock className="w-6 h-6 text-zinc-400" />
                    </div>
                    <h2 className="text-xl font-bold text-zinc-100 mb-2">Access Restricted</h2>
                    <p className="text-sm text-zinc-400 mb-6 leading-relaxed">
                        You need approval to create links on NoloLink.
                        {user.request_status === 'pending' && (
                            <span className="block mt-2 text-amber-400 font-medium">
                                Your request is currently pending approval.
                            </span>
                        )}
                        {user.request_status === 'rejected' && (
                            <span className="block mt-2 text-red-400 font-medium">
                                Your request was rejected.
                            </span>
                        )}
                    </p>
                    <Button
                        className="w-full"
                        disabled={user.request_status === 'pending'}
                        loading={isRequesting}
                        onClick={() => void handleRequestAccess()}
                    >
                        {user.request_status === 'pending' ? 'Request Pending' : 'Request Access'}
                    </Button>
                </div>
            </AppShell>
        );
    }

    const activeCampaignName =
        campaignFilterId !== null ? campaignMap.get(campaignFilterId)?.name : undefined;

    return (
        <AppShell
            title={activeCampaignName ? activeCampaignName : 'Links'}
            subtitle={
                activeCampaignName
                    ? `${total} ${total === 1 ? 'link' : 'links'} in this campaign`
                    : `${total} ${total === 1 ? 'link' : 'links'} in workspace`
            }
            onQuickCreate={() => openCreateDrawer('')}
            actions={
                <Button icon={<Plus className="w-4 h-4" />} onClick={() => openCreateDrawer('')}>
                    New Link
                </Button>
            }
        >
            <div className="space-y-5 pb-20">
                <QuickShortenBar
                    onQuickShorten={handleQuickShorten}
                    onOpenAdvanced={(prefill) => openCreateDrawer(prefill)}
                    onOpenBulkCreate={() => setShowBulkCreate(true)}
                    isCreating={isQuickCreating}
                />

                <LinksToolbar
                    search={search}
                    onSearchChange={updateSearch}
                    sortBy={sortBy}
                    onSortChange={updateSort}
                    statusFilter={statusFilter}
                    onStatusChange={updateStatus}
                    campaignId={campaignFilterId}
                    onCampaignChange={updateCampaign}
                    selectedTag={selectedTag}
                    onTagChange={updateTag}
                    protectedOnly={protectedOnly}
                    onProtectedOnlyChange={updateProtectedOnly}
                    hasExpiry={hasExpiry}
                    onHasExpiryChange={updateHasExpiry}
                    campaigns={campaigns}
                    tags={tags}
                    isRefreshing={isRefreshing}
                    onOpenUtmPresets={() => setShowUtmPresets(true)}
                    onExportCsv={() => void handleExportCsv()}
                    onImportCsv={(file) => void handleImportCsv(file)}
                    isExporting={isExporting}
                    isImporting={isImporting}
                    allSelected={allSelected}
                    hasLinks={links.length > 0}
                    onToggleSelectAll={toggleSelectAll}
                />

                {importResult && (
                    <div className="flex items-start justify-between gap-4 p-4 rounded-xl bg-[#121215] border border-zinc-800">
                        <div className="space-y-1 text-sm">
                            <p className="font-medium text-zinc-100">Import complete</p>
                            <p className="text-xs text-zinc-400">
                                <span className="text-emerald-400 font-medium">{importResult.created}</span> created
                                {importResult.skipped > 0 && (
                                    <>
                                        , <span className="text-amber-400 font-medium">{importResult.skipped}</span> skipped
                                    </>
                                )}
                            </p>
                            {importResult.errors.length > 0 && (
                                <ul className="pt-1 space-y-0.5 text-xs text-zinc-500">
                                    {importResult.errors.slice(0, 5).map((e, i) => (
                                        <li key={i}>{e}</li>
                                    ))}
                                </ul>
                            )}
                        </div>
                        <button
                            type="button"
                            onClick={() => setImportResult(null)}
                            aria-label="Dismiss import result"
                            className="p-1 text-zinc-500 hover:text-zinc-200 cursor-pointer"
                        >
                            <X className="w-4 h-4" />
                        </button>
                    </div>
                )}

                {error && (
                    <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/25 text-sm text-red-300">
                        {error}
                    </div>
                )}

                {/* Link List */}
                {isInitialLoading ? (
                    <div className="bg-[#121215] border border-zinc-800 rounded-2xl overflow-hidden">
                        {Array.from({ length: 5 }).map((_, i) => (
                            <LinkRowSkeleton key={i} />
                        ))}
                    </div>
                ) : links.length === 0 ? (
                    <EmptyState
                        icon={<Link2 className="w-5 h-5" />}
                        title={search || selectedTag || campaignFilterId !== null || statusFilter !== null || protectedOnly || hasExpiry ? 'No matching links' : 'No links yet'}
                        description={
                            search || selectedTag || campaignFilterId !== null || statusFilter !== null || protectedOnly || hasExpiry
                                ? 'Try adjusting your search or clearing active filters.'
                                : 'Paste a URL in the bar above or click New Link to create your first short link.'
                        }
                        action={
                            <Button size="sm" icon={<Plus className="w-3.5 h-3.5" />} onClick={() => openCreateDrawer('')}>
                                Create Link
                            </Button>
                        }
                    />
                ) : (
                    <>
                        <div
                            className={`bg-[#121215] border border-zinc-800 rounded-2xl overflow-hidden transition-opacity ${
                                isRefreshing ? 'opacity-70' : 'opacity-100'
                            }`}
                        >
                            {links.map((link) => (
                                <LinkRow
                                    key={link.id}
                                    link={link}
                                    campaign={link.campaign_id ? campaignMap.get(link.campaign_id) : undefined}
                                    selected={selectedIds.has(link.id)}
                                    copied={copiedKey === `link-${link.id}`}
                                    onToggleSelect={toggleSelect}
                                    onCopy={(url, key) => void copy(url, key, 'Short URL copied')}
                                    onEdit={(target) => {
                                        setDrawerMode('edit');
                                        setEditingLink(target);
                                        setDrawerOpen(true);
                                    }}
                                    onDelete={(target) => void handleDeleteLink(target)}
                                    onShowQr={(target) => setQrLink(target)}
                                    onFilterCampaign={(id) => updateCampaign(id)}
                                    onFilterTag={(tag) => updateTag(tag)}
                                />
                            ))}
                        </div>

                        <PaginationBar
                            page={page}
                            pageSize={pageSize}
                            total={total}
                            onPageChange={setPage}
                            onPageSizeChange={updatePageSize}
                        />
                    </>
                )}
            </div>

            <BulkActionBar
                count={selectedIds.size}
                onBulkEdit={() => setShowBulkEdit(true)}
                onClear={() => setSelectedIds(new Set())}
            />

            <LinkFormDrawer
                open={drawerOpen}
                mode={drawerMode}
                editingLink={editingLink}
                initialUrl={drawerPrefillUrl}
                defaultCampaignId={campaignFilterId}
                campaigns={campaigns}
                utmPresets={utmPresets}
                onClose={() => setDrawerOpen(false)}
                onCreate={handleCreateLink}
                onUpdate={handleUpdateLink}
                onCreatePreset={addPreset}
                onOpenManagePresets={() => setShowUtmPresets(true)}
            />

            <UtmPresetsModal
                open={showUtmPresets}
                presets={utmPresets}
                onClose={() => setShowUtmPresets(false)}
                onCreate={addPreset}
                onUpdate={editPreset}
                onDelete={removePreset}
            />

            <BulkCreateModal
                open={showBulkCreate}
                campaigns={campaigns}
                onClose={() => setShowBulkCreate(false)}
                onCreateBulk={handleBulkCreate}
            />

            <BulkEditModal
                open={showBulkEdit}
                count={selectedIds.size}
                campaigns={campaigns}
                utmPresets={utmPresets}
                onClose={() => setShowBulkEdit(false)}
                onApply={handleBulkEdit}
            />

            <QrCodeModal link={qrLink} onClose={() => setQrLink(null)} />
        </AppShell>
    );
}
