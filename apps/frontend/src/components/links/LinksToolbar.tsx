import { useRef } from 'react';
import type { ChangeEvent } from 'react';
import {
    Clock,
    Download,
    Loader2,
    Lock,
    Search,
    Tag,
    Tags,
    Upload,
    X,
} from 'lucide-react';
import type { Campaign, LinkSortBy, TagSummary } from '../../lib/api';

interface LinksToolbarProps {
    search: string;
    onSearchChange: (val: string) => void;
    sortBy: LinkSortBy;
    onSortChange: (val: LinkSortBy) => void;
    statusFilter: boolean | null;
    onStatusChange: (val: boolean | null) => void;
    campaignId: number | null;
    onCampaignChange: (val: number | null) => void;
    selectedTag: string | null;
    onTagChange: (val: string | null) => void;
    protectedOnly: boolean;
    onProtectedOnlyChange: (val: boolean) => void;
    hasExpiry: boolean;
    onHasExpiryChange: (val: boolean) => void;
    campaigns: Campaign[];
    tags: TagSummary[];
    isRefreshing: boolean;
    onOpenUtmPresets: () => void;
    onExportCsv: () => void;
    onImportCsv: (file: File) => void;
    isExporting: boolean;
    isImporting: boolean;
    allSelected: boolean;
    hasLinks: boolean;
    onToggleSelectAll: () => void;
}

export function LinksToolbar({
    search,
    onSearchChange,
    sortBy,
    onSortChange,
    statusFilter,
    onStatusChange,
    campaignId,
    onCampaignChange,
    selectedTag,
    onTagChange,
    protectedOnly,
    onProtectedOnlyChange,
    hasExpiry,
    onHasExpiryChange,
    campaigns,
    tags,
    isRefreshing,
    onOpenUtmPresets,
    onExportCsv,
    onImportCsv,
    isExporting,
    isImporting,
    allSelected,
    hasLinks,
    onToggleSelectAll,
}: LinksToolbarProps) {
    const fileInputRef = useRef<HTMLInputElement>(null);

    const hasActiveFilters = Boolean(
        search.trim() ||
            statusFilter !== null ||
            campaignId !== null ||
            selectedTag ||
            protectedOnly ||
            hasExpiry
    );

    const clearFilters = () => {
        onSearchChange('');
        onStatusChange(null);
        onCampaignChange(null);
        onTagChange(null);
        onProtectedOnlyChange(false);
        onHasExpiryChange(false);
    };

    const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) onImportCsv(file);
        if (fileInputRef.current) fileInputRef.current.value = '';
    };

    return (
        <div className="space-y-3">
            <div className="flex flex-col lg:flex-row lg:items-center gap-2.5">
                {/* Search */}
                <div className="relative flex-1 min-w-0">
                    <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                        type="text"
                        value={search}
                        onChange={(e) => onSearchChange(e.target.value)}
                        placeholder="Search by alias, title, URL, or tag..."
                        aria-label="Search links"
                        className="w-full bg-[#121215] border border-zinc-800 rounded-xl pl-9 pr-9 py-2 text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-sky-500/50 transition-colors"
                    />
                    {isRefreshing ? (
                        <Loader2 className="w-3.5 h-3.5 text-sky-400 animate-spin absolute right-3 top-1/2 -translate-y-1/2" />
                    ) : search ? (
                        <button
                            type="button"
                            onClick={() => onSearchChange('')}
                            aria-label="Clear search"
                            className="p-0.5 text-zinc-500 hover:text-zinc-200 absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer"
                        >
                            <X className="w-3.5 h-3.5" />
                        </button>
                    ) : null}
                </div>

                {/* Selects & Utilities */}
                <div className="flex items-center gap-2 flex-wrap">
                    <select
                        value={sortBy}
                        onChange={(e) => onSortChange(e.target.value as LinkSortBy)}
                        aria-label="Sort links"
                        className="bg-[#121215] border border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-200 focus:outline-none focus:border-sky-500/50 cursor-pointer"
                    >
                        <option value="newest">Newest</option>
                        <option value="oldest">Oldest</option>
                        <option value="most_clicked">Most clicked</option>
                        <option value="least_clicked">Least clicked</option>
                        <option value="expiring_soon">Expiring soon</option>
                    </select>

                    <select
                        value={statusFilter === null ? '' : String(statusFilter)}
                        onChange={(e) => onStatusChange(e.target.value === '' ? null : e.target.value === 'true')}
                        aria-label="Filter by status"
                        className="bg-[#121215] border border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-200 focus:outline-none focus:border-sky-500/50 cursor-pointer"
                    >
                        <option value="">All status</option>
                        <option value="true">Active</option>
                        <option value="false">Disabled</option>
                    </select>

                    {campaigns.length > 0 && (
                        <select
                            value={campaignId ?? ''}
                            onChange={(e) => onCampaignChange(e.target.value ? Number(e.target.value) : null)}
                            aria-label="Filter by campaign"
                            className="bg-[#121215] border border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-200 focus:outline-none focus:border-sky-500/50 cursor-pointer max-w-[160px]"
                        >
                            <option value="">All campaigns</option>
                            {campaigns.map((c) => (
                                <option key={c.id} value={c.id}>
                                    {c.name}
                                </option>
                            ))}
                        </select>
                    )}

                    <div className="flex items-center gap-1 ml-auto lg:ml-0">
                        <button
                            type="button"
                            onClick={onOpenUtmPresets}
                            title="Manage UTM Presets"
                            className="inline-flex items-center gap-1.5 px-2.5 py-2 rounded-xl text-xs font-medium text-zinc-400 hover:text-sky-400 bg-[#121215] border border-zinc-800 hover:border-sky-500/30 transition-colors cursor-pointer"
                        >
                            <Tags className="w-3.5 h-3.5" />
                            <span className="hidden sm:inline">UTM Presets</span>
                        </button>
                        <button
                            type="button"
                            onClick={onExportCsv}
                            disabled={isExporting}
                            title="Export CSV"
                            aria-label="Export CSV"
                            className="p-2 rounded-xl text-zinc-400 hover:text-emerald-400 bg-[#121215] border border-zinc-800 hover:border-emerald-500/30 transition-colors disabled:opacity-50 cursor-pointer"
                        >
                            <Download className="w-3.5 h-3.5" />
                        </button>
                        <button
                            type="button"
                            onClick={() => fileInputRef.current?.click()}
                            disabled={isImporting}
                            title="Import CSV"
                            aria-label="Import CSV"
                            className="p-2 rounded-xl text-zinc-400 hover:text-violet-400 bg-[#121215] border border-zinc-800 hover:border-violet-500/30 transition-colors disabled:opacity-50 cursor-pointer"
                        >
                            <Upload className="w-3.5 h-3.5" />
                        </button>
                        <input
                            ref={fileInputRef}
                            type="file"
                            accept=".csv"
                            onChange={handleFileChange}
                            className="hidden"
                        />
                    </div>
                </div>
            </div>

            {/* Filter chips & Select All */}
            <div className="flex items-center gap-2 flex-wrap">
                {hasLinks && (
                    <button
                        type="button"
                        onClick={onToggleSelectAll}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs border transition-colors cursor-pointer ${
                            allSelected
                                ? 'bg-sky-500/15 text-sky-400 border-sky-500/30'
                                : 'bg-zinc-900/60 text-zinc-400 border-zinc-800 hover:border-zinc-700'
                        }`}
                    >
                        {allSelected ? 'Deselect all' : 'Select all'}
                    </button>
                )}

                <button
                    type="button"
                    onClick={() => onProtectedOnlyChange(!protectedOnly)}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs border transition-colors cursor-pointer ${
                        protectedOnly
                            ? 'bg-amber-500/15 text-amber-400 border-amber-500/30'
                            : 'bg-zinc-900/60 text-zinc-400 border-zinc-800 hover:border-zinc-700'
                    }`}
                >
                    <Lock className="w-3 h-3" />
                    Protected
                </button>

                <button
                    type="button"
                    onClick={() => onHasExpiryChange(!hasExpiry)}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs border transition-colors cursor-pointer ${
                        hasExpiry
                            ? 'bg-yellow-500/15 text-yellow-400 border-yellow-500/30'
                            : 'bg-zinc-900/60 text-zinc-400 border-zinc-800 hover:border-zinc-700'
                    }`}
                >
                    <Clock className="w-3 h-3" />
                    Has expiry
                </button>

                {tags.slice(0, 8).map((t) => {
                    const active = selectedTag?.toLowerCase() === t.tag.toLowerCase();
                    return (
                        <button
                            key={t.tag}
                            type="button"
                            onClick={() => onTagChange(active ? null : t.tag)}
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs border transition-colors cursor-pointer ${
                                active
                                    ? 'bg-sky-500/15 text-sky-400 border-sky-500/30'
                                    : 'bg-zinc-900/60 text-zinc-400 border-zinc-800 hover:border-zinc-700'
                            }`}
                        >
                            <Tag className="w-2.5 h-2.5" />
                            <span>{t.tag}</span>
                            <span className="text-[10px] opacity-60">{t.count}</span>
                        </button>
                    );
                })}

                {hasActiveFilters && (
                    <button
                        type="button"
                        onClick={clearFilters}
                        className="inline-flex items-center gap-1 px-2 py-1 text-xs text-zinc-500 hover:text-zinc-200 transition-colors cursor-pointer"
                    >
                        <X className="w-3 h-3" />
                        Clear filters
                    </button>
                )}
            </div>
        </div>
    );
}
