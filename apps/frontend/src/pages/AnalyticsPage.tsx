import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Bot, Clock, Link2, MousePointerClick, UserCheck } from 'lucide-react';
import type { AnalyticsTimeRange } from '../lib/api';
import { useAnalyticsOverview, useCampaigns } from '../hooks';
import { AppShell } from '../components/layout/AppShell';
import { Skeleton, StatCardSkeleton } from '../components/ui';
import {
    AnalyticsControls,
    BreakdownListCard,
    ClicksAreaChart,
    DevicePieCard,
    KpiCard,
    TopLinksCard,
} from '../components/analytics';

export default function AnalyticsPage() {
    const [searchParams, setSearchParams] = useSearchParams();
    const [timeRange, setTimeRange] = useState<AnalyticsTimeRange>('30d');
    const [excludeCrawlers, setExcludeCrawlers] = useState(false);
    const [campaignId, setCampaignId] = useState<number | null>(() => {
        const param = searchParams.get('campaign');
        return param ? Number(param) || null : null;
    });

    const { campaigns } = useCampaigns(true);
    const { data, isInitialLoading, isRefreshing, error } = useAnalyticsOverview({
        timeRange,
        excludeCrawlers,
        campaignId,
    });

    const handleCampaignChange = (nextId: number | null) => {
        setCampaignId(nextId);
        const next = new URLSearchParams(searchParams);
        if (nextId !== null) next.set('campaign', String(nextId));
        else next.delete('campaign');
        setSearchParams(next, { replace: true });
    };

    return (
        <AppShell
            title={data?.campaign ? `${data.campaign.name} Analytics` : 'Org Analytics'}
            subtitle={
                data?.campaign
                    ? 'Performance metrics scoped to this campaign'
                    : 'Aggregate click activity across your workspace'
            }
            actions={
                <AnalyticsControls
                    timeRange={timeRange}
                    onTimeRangeChange={setTimeRange}
                    excludeCrawlers={excludeCrawlers}
                    onExcludeCrawlersChange={setExcludeCrawlers}
                    campaigns={campaigns}
                    campaignId={campaignId}
                    onCampaignIdChange={handleCampaignChange}
                    isRefreshing={isRefreshing}
                />
            }
        >
            {error && (
                <div className="mb-6 p-4 rounded-xl bg-red-500/10 border border-red-500/25 text-sm text-red-300">
                    {error}
                </div>
            )}

            {isInitialLoading ? (
                <div className="space-y-6">
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                        {Array.from({ length: 4 }).map((_, i) => (
                            <StatCardSkeleton key={i} />
                        ))}
                    </div>
                    <Skeleton className="h-72 w-full rounded-2xl" />
                </div>
            ) : data ? (
                <div className={`space-y-6 transition-opacity ${isRefreshing ? 'opacity-70' : 'opacity-100'}`}>
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                        <KpiCard
                            label="Period Clicks"
                            value={data.summary.period_clicks.toLocaleString()}
                            sublabel={`${data.summary.total_clicks.toLocaleString()} all-time total`}
                            icon={<MousePointerClick className="w-4 h-4" />}
                            accent="sky"
                        />
                        <KpiCard
                            label="Human Clicks"
                            value={data.summary.human_clicks.toLocaleString()}
                            sublabel={`${data.summary.crawler_previews.toLocaleString()} crawler previews`}
                            icon={<UserCheck className="w-4 h-4" />}
                            accent="emerald"
                        />
                        <KpiCard
                            label="Active Links"
                            value={`${data.summary.active_links} / ${data.summary.total_links}`}
                            sublabel={`${data.summary.campaign_count} campaigns`}
                            icon={<Link2 className="w-4 h-4" />}
                            accent="violet"
                        />
                        <KpiCard
                            label="Expiring Soon"
                            value={data.summary.expiring_soon_links}
                            sublabel={excludeCrawlers ? 'Crawler events hidden' : 'Within the next 7 days'}
                            icon={excludeCrawlers ? <Bot className="w-4 h-4" /> : <Clock className="w-4 h-4" />}
                            accent="amber"
                        />
                    </div>

                    <ClicksAreaChart
                        title={`Clicks Over Time (${timeRange === 'all' ? 'All Time' : `Last ${timeRange}`})`}
                        data={data.clicks_over_time}
                        timeRange={timeRange}
                    />

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        <BreakdownListCard
                            title="Top Countries"
                            items={data.top_countries.map((c) => ({ label: c.country || 'Unknown', count: c.count }))}
                        />
                        <BreakdownListCard
                            title="Top Referrers"
                            items={data.top_referrers.map((r) => ({ label: r.referrer || 'Direct', count: r.count }))}
                            barColorClass="bg-linear-to-r from-violet-500 to-fuchsia-500"
                        />
                        <DevicePieCard data={data.device_breakdown} />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <BreakdownListCard
                            title="Browsers"
                            items={data.browser_breakdown.map((b) => ({ label: b.browser || 'Unknown', count: b.count }))}
                            barColorClass="bg-linear-to-r from-emerald-500 to-teal-500"
                        />
                        <BreakdownListCard
                            title="Operating Systems"
                            items={data.os_breakdown.map((o) => ({ label: o.os || 'Unknown', count: o.count }))}
                            barColorClass="bg-linear-to-r from-amber-500 to-orange-500"
                        />
                    </div>

                    <TopLinksCard links={data.top_links} />
                </div>
            ) : null}
        </AppShell>
    );
}
