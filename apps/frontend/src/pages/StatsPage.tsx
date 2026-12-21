import { useEffect, useRef, useState } from 'react';
import { useParams, Link as RouterLink } from 'react-router-dom';
import QRCode from 'react-qr-code';
import { ArrowLeft, Check, Copy, Download, ExternalLink } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { fetchLinkStats } from '../lib/api';
import type { AnalyticsTimeRange, Link } from '../lib/api';
import { buildShortUrl, formatShortDisplay } from '../lib/urls';
import { useCopyToClipboard } from '../hooks/useCopyToClipboard';
import { AppShell } from '../components/layout/AppShell';
import {
    AnalyticsControls,
    BreakdownListCard,
    ClicksAreaChart,
    DevicePieCard,
    KpiCard,
} from '../components/analytics';
import { Badge, Button } from '../components/ui';

export default function StatsPage() {
    const { shortCode } = useParams<{ shortCode: string }>();
    const { token, isAuthenticated, isLoading: authLoading } = useAuth();
    const { copiedKey, copy } = useCopyToClipboard();
    const qrRef = useRef<HTMLDivElement>(null);

    const [link, setLink] = useState<Link | null>(null);
    const [isInitialLoading, setIsInitialLoading] = useState(true);
    const [isRefreshing, setIsRefreshing] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [timeRange, setTimeRange] = useState<AnalyticsTimeRange>('30d');
    const [excludeCrawlers, setExcludeCrawlers] = useState(false);
    const hasLoadedRef = useRef(false);

    useEffect(() => {
        if (authLoading) return;

        if (isAuthenticated && shortCode) {
            void loadStats();
        } else if (!isAuthenticated) {
            window.location.href = buildShortUrl(shortCode || '');
        }
    }, [isAuthenticated, token, shortCode, authLoading, timeRange, excludeCrawlers]);

    async function loadStats() {
        try {
            if (!hasLoadedRef.current) setIsInitialLoading(true);
            else setIsRefreshing(true);
            setError(null);

            if (!shortCode || !isAuthenticated) return;
            const data = await fetchLinkStats(token, shortCode, {
                time_range: timeRange,
                exclude_crawlers: excludeCrawlers,
            });
            setLink(data);
            hasLoadedRef.current = true;
        } catch (err: any) {
            console.error(err);
            if (err.status === 403) {
                window.location.href = buildShortUrl(shortCode || '');
                return;
            }
            setError(err.message || 'Failed to load stats');
        } finally {
            setIsInitialLoading(false);
            setIsRefreshing(false);
        }
    }

    const downloadPng = () => {
        const svgEl = qrRef.current?.querySelector('svg');
        if (!svgEl || !link) return;
        const source = new XMLSerializer().serializeToString(svgEl);
        const blob = new Blob([source], { type: 'image/svg+xml;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const img = new Image();
        img.onload = () => {
            const canvas = document.createElement('canvas');
            canvas.width = 512;
            canvas.height = 512;
            const ctx = canvas.getContext('2d');
            if (!ctx) return;
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, 512, 512);
            ctx.drawImage(img, 40, 40, 432, 432);
            URL.revokeObjectURL(url);
            const a = document.createElement('a');
            a.href = canvas.toDataURL('image/png');
            a.download = `nololink-${link.short_code}.png`;
            a.click();
        };
        img.src = url;
    };

    const downloadSvg = () => {
        const svgEl = qrRef.current?.querySelector('svg');
        if (!svgEl || !link) return;
        const source = new XMLSerializer().serializeToString(svgEl);
        const blob = new Blob([source], { type: 'image/svg+xml;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `nololink-${link.short_code}.svg`;
        a.click();
        URL.revokeObjectURL(url);
    };

    if (isInitialLoading) {
        return <div className="min-h-screen bg-[#09090b] p-8 text-center text-zinc-300">Loading stats...</div>;
    }

    if (error) {
        return (
            <div className="min-h-screen bg-[#09090b] text-zinc-100 font-sans p-8 flex flex-col items-center justify-center">
                <div className="bg-[#121215] border border-red-500/25 text-red-400 px-6 py-6 rounded-2xl max-w-md w-full text-center">
                    <h2 className="text-xl font-bold mb-2">Error</h2>
                    <p className="text-sm text-zinc-300">{error}</p>
                    <RouterLink to="/" className="inline-block mt-5 text-sm text-sky-400 hover:text-sky-300">
                        &larr; Back to Dashboard
                    </RouterLink>
                </div>
            </div>
        );
    }

    if (!link) return null;

    const shortUrl = buildShortUrl(link.short_code);
    const shortDisplay = formatShortDisplay(link.short_code);
    const hasAnalytics = link.track_activity;
    const sumCounts = (items?: { count: number }[]) => (items || []).reduce((sum, item) => sum + item.count, 0);
    const visitorCount = (label: string) =>
        (link.visitor_type_breakdown || []).find((item) => item.type.toLowerCase().includes(label))?.count || 0;
    const trackedEvents = sumCounts(link.visitor_type_breakdown) || sumCounts(link.device_breakdown);
    const totalClicks = Math.max(link.clicks || 0, trackedEvents);
    const humanClicks = visitorCount('human');
    const crawlerPreviews = visitorCount('crawler');

    return (
        <AppShell
            title={link.title || 'Link Statistics'}
            subtitle={`Stats for /${link.short_code}`}
            actions={
                <div className="flex items-center gap-2 flex-wrap">
                    <AnalyticsControls
                        timeRange={timeRange}
                        onTimeRangeChange={setTimeRange}
                        excludeCrawlers={excludeCrawlers}
                        onExcludeCrawlersChange={setExcludeCrawlers}
                        isRefreshing={isRefreshing}
                    />
                    <RouterLink
                        to="/"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-xs font-medium text-zinc-300 transition-colors"
                    >
                        <ArrowLeft className="w-3.5 h-3.5" />
                        Back
                    </RouterLink>
                </div>
            }
        >
            <div className={`space-y-6 transition-opacity ${isRefreshing ? 'opacity-70' : 'opacity-100'}`}>
                {/* Top Summary Grid */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                    <div className="bg-[#121215] border border-zinc-800 rounded-2xl p-6 flex flex-col items-center justify-center">
                        <div className="text-5xl font-bold text-zinc-100 tabular-nums mb-1">{totalClicks}</div>
                        <div className="text-xs text-zinc-500 font-medium uppercase tracking-wider">Total Clicks</div>
                    </div>

                    <div className="bg-[#121215] border border-zinc-800 rounded-2xl p-5 flex flex-col items-center justify-center gap-3">
                        <div ref={qrRef} className="bg-white p-2.5 rounded-xl">
                            <QRCode value={shortUrl} size={96} />
                        </div>
                        <div className="flex items-center gap-2">
                            <Button variant="secondary" size="xs" icon={<Download className="w-3 h-3" />} onClick={downloadPng}>
                                PNG
                            </Button>
                            <Button variant="outline" size="xs" icon={<Download className="w-3 h-3" />} onClick={downloadSvg}>
                                SVG
                            </Button>
                        </div>
                    </div>

                    <div className="bg-[#121215] border border-zinc-800 rounded-2xl p-6 flex flex-col justify-center space-y-4 min-w-0">
                        <div>
                            <div className="text-[10px] text-zinc-500 uppercase tracking-wider mb-1">Short URL</div>
                            <div className="flex items-center gap-2">
                                <a
                                    href={shortUrl}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="font-mono text-sm text-sky-400 hover:text-sky-300 truncate inline-flex items-center gap-1"
                                >
                                    {shortDisplay}
                                    <ExternalLink className="w-3 h-3 shrink-0" />
                                </a>
                                <button
                                    type="button"
                                    onClick={() => void copy(shortUrl, 'stats-url', 'Short URL copied')}
                                    aria-label="Copy short URL"
                                    className="p-1 rounded-md text-zinc-500 hover:text-zinc-100 hover:bg-zinc-800 cursor-pointer"
                                >
                                    {copiedKey === 'stats-url' ? (
                                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                                    ) : (
                                        <Copy className="w-3.5 h-3.5" />
                                    )}
                                </button>
                            </div>
                        </div>

                        <div>
                            <div className="text-[10px] text-zinc-500 uppercase tracking-wider mb-1">Destination</div>
                            <div className="text-xs text-zinc-300 truncate" title={link.original_url}>
                                {link.original_url}
                            </div>
                        </div>

                        <div className="flex items-center gap-2 flex-wrap">
                            <Badge variant={hasAnalytics ? 'success' : 'warning'} size="xs">
                                {hasAnalytics ? 'Advanced Analytics Enabled' : 'Basic Tracking Only'}
                            </Badge>
                            {!link.is_active && <Badge variant="danger" size="xs">Disabled</Badge>}
                        </div>
                    </div>
                </div>

                {!hasAnalytics ? (
                    <div className="bg-amber-500/10 border border-amber-500/20 rounded-2xl p-8 text-center text-amber-400">
                        <h3 className="text-base font-semibold mb-1">Advanced Analytics Disabled</h3>
                        <p className="text-xs text-amber-300/80">
                            Enable Detailed Analytics in the link settings to see charts and visitor breakdowns.
                        </p>
                    </div>
                ) : (
                    <>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <KpiCard label="Tracked Events" value={trackedEvents} accent="sky" />
                            <KpiCard label="Human Clicks" value={humanClicks} accent="emerald" />
                            <KpiCard label="Crawler Previews" value={crawlerPreviews} accent="amber" />
                        </div>

                        <ClicksAreaChart
                            title={`Clicks (${timeRange === 'all' ? 'All Time' : `Last ${timeRange}`})`}
                            data={link.clicks_over_time || []}
                            timeRange={timeRange}
                        />

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                            <BreakdownListCard
                                title="Top Countries"
                                items={(link.top_countries || []).map((c) => ({ label: c.country || 'Unknown', count: c.count }))}
                            />
                            <BreakdownListCard
                                title="Top Referrers"
                                items={(link.top_referrers || []).map((r) => ({ label: r.referrer || 'Direct', count: r.count }))}
                                barColorClass="bg-linear-to-r from-violet-500 to-fuchsia-500"
                            />
                            <DevicePieCard data={link.device_breakdown || []} />
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                            <BreakdownListCard
                                title="Browsers"
                                items={(link.browser_breakdown || []).map((b) => ({ label: b.browser || 'Unknown', count: b.count }))}
                                barColorClass="bg-linear-to-r from-emerald-500 to-teal-500"
                            />
                            <BreakdownListCard
                                title="Operating Systems"
                                items={(link.os_breakdown || []).map((o) => ({ label: o.os || 'Unknown', count: o.count }))}
                                barColorClass="bg-linear-to-r from-amber-500 to-orange-500"
                            />
                        </div>
                    </>
                )}
            </div>
        </AppShell>
    );
}
