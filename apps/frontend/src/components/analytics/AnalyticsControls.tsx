import { Bot, Loader2 } from 'lucide-react';
import type { AnalyticsTimeRange, Campaign } from '../../lib/api';

const TIME_RANGES: { value: AnalyticsTimeRange; label: string }[] = [
    { value: '24h', label: '24h' },
    { value: '7d', label: '7d' },
    { value: '30d', label: '30d' },
    { value: '90d', label: '90d' },
    { value: 'all', label: 'All' },
];

interface AnalyticsControlsProps {
    timeRange: AnalyticsTimeRange;
    onTimeRangeChange: (val: AnalyticsTimeRange) => void;
    excludeCrawlers: boolean;
    onExcludeCrawlersChange: (val: boolean) => void;
    campaigns?: Campaign[];
    campaignId?: number | null;
    onCampaignIdChange?: (val: number | null) => void;
    isRefreshing?: boolean;
}

export function AnalyticsControls({
    timeRange,
    onTimeRangeChange,
    excludeCrawlers,
    onExcludeCrawlersChange,
    campaigns,
    campaignId = null,
    onCampaignIdChange,
    isRefreshing = false,
}: AnalyticsControlsProps) {
    return (
        <div className="flex flex-wrap items-center gap-2.5">
            {/* Time Range Segmented Control */}
            <div className="inline-flex items-center p-1 rounded-xl bg-[#121215] border border-zinc-800">
                {TIME_RANGES.map((item) => {
                    const active = timeRange === item.value;
                    return (
                        <button
                            key={item.value}
                            type="button"
                            onClick={() => onTimeRangeChange(item.value)}
                            className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                                active
                                    ? 'bg-sky-500/15 text-sky-400 border border-sky-500/25'
                                    : 'text-zinc-400 hover:text-zinc-200 border border-transparent'
                            }`}
                        >
                            {item.label}
                        </button>
                    );
                })}
            </div>

            {/* Exclude Crawlers Toggle */}
            <button
                type="button"
                onClick={() => onExcludeCrawlersChange(!excludeCrawlers)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium border transition-colors cursor-pointer ${
                    excludeCrawlers
                        ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                        : 'bg-[#121215] text-zinc-400 border-zinc-800 hover:border-zinc-700 hover:text-zinc-200'
                }`}
            >
                <Bot className="w-3.5 h-3.5" />
                {excludeCrawlers ? 'Humans only' : 'Exclude crawlers'}
            </button>

            {/* Optional Campaign Scope Selector */}
            {campaigns && onCampaignIdChange && (
                <select
                    value={campaignId ?? ''}
                    onChange={(e) => onCampaignIdChange(e.target.value ? Number(e.target.value) : null)}
                    aria-label="Scope analytics to campaign"
                    className="bg-[#121215] border border-zinc-800 rounded-xl px-3 py-1.5 text-xs text-zinc-200 focus:outline-none focus:border-sky-500/50 cursor-pointer"
                >
                    <option value="">Entire Organization</option>
                    {campaigns.map((c) => (
                        <option key={c.id} value={c.id}>
                            {c.name}
                        </option>
                    ))}
                </select>
            )}

            {isRefreshing && <Loader2 className="w-4 h-4 text-sky-400 animate-spin" />}
        </div>
    );
}
