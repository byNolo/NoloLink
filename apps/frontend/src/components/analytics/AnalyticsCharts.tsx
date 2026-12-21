import type { ReactNode } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import {
    Area,
    AreaChart,
    Cell,
    Legend,
    Pie,
    PieChart,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from 'recharts';
import { ArrowUpRight } from 'lucide-react';
import type { TopLinkStat } from '../../lib/api';

interface KpiCardProps {
    label: string;
    value: string | number;
    sublabel?: string;
    icon?: ReactNode;
    accent?: 'sky' | 'emerald' | 'violet' | 'amber';
}

const accentText: Record<NonNullable<KpiCardProps['accent']>, string> = {
    sky: 'text-sky-400 bg-sky-500/10 border-sky-500/20',
    emerald: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
    violet: 'text-violet-400 bg-violet-500/10 border-violet-500/20',
    amber: 'text-amber-400 bg-amber-500/10 border-amber-500/20',
};

export function KpiCard({ label, value, sublabel, icon, accent = 'sky' }: KpiCardProps) {
    return (
        <div className="bg-[#121215] border border-zinc-800 rounded-2xl p-5 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium uppercase tracking-wider text-zinc-500">{label}</span>
                {icon && (
                    <span className={`p-1.5 rounded-lg border ${accentText[accent]}`}>{icon}</span>
                )}
            </div>
            <div className="text-3xl font-bold text-zinc-100 tabular-nums tracking-tight">{value}</div>
            {sublabel && <div className="text-xs text-zinc-500">{sublabel}</div>}
        </div>
    );
}

interface ClicksAreaChartProps {
    title: string;
    data: { date: string; count: number }[];
    timeRange?: string;
}

export function ClicksAreaChart({ title, data, timeRange }: ClicksAreaChartProps) {
    const formatTick = (val: string) => {
        if (timeRange === '24h' && val.includes(' ')) {
            return val.split(' ')[1] || val;
        }
        const date = new Date(val);
        if (Number.isNaN(date.getTime())) return val;
        return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
    };

    return (
        <div className="bg-[#121215] border border-zinc-800 rounded-2xl p-6">
            <h3 className="text-sm font-semibold text-zinc-200 mb-5">{title}</h3>
            {data.length === 0 ? (
                <div className="h-60 flex items-center justify-center text-sm text-zinc-500">
                    No click events in this time range
                </div>
            ) : (
                <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={data}>
                            <defs>
                                <linearGradient id="noloClicksGradient" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor="#38bdf8" stopOpacity={0.5} />
                                    <stop offset="95%" stopColor="#2563eb" stopOpacity={0} />
                                </linearGradient>
                            </defs>
                            <XAxis
                                dataKey="date"
                                stroke="#52525b"
                                tick={{ fill: '#71717a', fontSize: 11 }}
                                tickFormatter={formatTick}
                                axisLine={false}
                                tickLine={false}
                            />
                            <YAxis
                                stroke="#52525b"
                                tick={{ fill: '#71717a', fontSize: 11 }}
                                allowDecimals={false}
                                axisLine={false}
                                tickLine={false}
                                width={36}
                            />
                            <Tooltip
                                contentStyle={{
                                    backgroundColor: '#18181b',
                                    borderColor: '#27272a',
                                    borderRadius: '12px',
                                    color: '#f4f4f5',
                                    fontSize: '12px',
                                }}
                                itemStyle={{ color: '#38bdf8' }}
                                labelStyle={{ color: '#a1a1aa' }}
                            />
                            <Area
                                type="monotone"
                                dataKey="count"
                                stroke="#38bdf8"
                                strokeWidth={2}
                                fillOpacity={1}
                                fill="url(#noloClicksGradient)"
                            />
                        </AreaChart>
                    </ResponsiveContainer>
                </div>
            )}
        </div>
    );
}

interface BreakdownListCardProps {
    title: string;
    items: { label: string; count: number }[];
    barColorClass?: string;
}

export function BreakdownListCard({
    title,
    items,
    barColorClass = 'bg-linear-to-r from-sky-500 to-blue-600',
}: BreakdownListCardProps) {
    const maxCount = Math.max(1, ...items.map((i) => i.count));

    return (
        <div className="bg-[#121215] border border-zinc-800 rounded-2xl p-6">
            <h3 className="text-sm font-semibold text-zinc-200 mb-4">{title}</h3>
            {items.length === 0 ? (
                <p className="text-xs text-zinc-500 py-4">No data yet</p>
            ) : (
                <div className="space-y-3">
                    {items.map((item, idx) => (
                        <div key={`${item.label}-${idx}`} className="space-y-1">
                            <div className="flex items-center justify-between gap-3 text-xs">
                                <span className="text-zinc-300 truncate" title={item.label}>
                                    {item.label}
                                </span>
                                <span className="text-zinc-500 font-medium tabular-nums shrink-0">
                                    {item.count.toLocaleString()}
                                </span>
                            </div>
                            <div className="h-1.5 w-full rounded-full bg-zinc-800/80 overflow-hidden">
                                <div
                                    className={`h-full rounded-full ${barColorClass}`}
                                    style={{ width: `${(item.count / maxCount) * 100}%` }}
                                />
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}

const PIE_COLORS = ['#38bdf8', '#2563eb', '#8b5cf6', '#f59e0b', '#10b981'];

export function DevicePieCard({
    title = 'Devices',
    data,
}: {
    title?: string;
    data: { device: string; count: number }[];
}) {
    const chartData = data.map((item) => ({
        device: item.device === 'crawler' ? 'crawler previews' : item.device,
        count: item.count,
    }));

    return (
        <div className="bg-[#121215] border border-zinc-800 rounded-2xl p-6">
            <h3 className="text-sm font-semibold text-zinc-200 mb-4">{title}</h3>
            <div className="h-52">
                {chartData.length > 0 ? (
                    <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                            <Pie
                                data={chartData}
                                cx="50%"
                                cy="50%"
                                innerRadius={42}
                                outerRadius={72}
                                paddingAngle={4}
                                dataKey="count"
                                nameKey="device"
                                stroke="none"
                            >
                                {chartData.map((_, index) => (
                                    <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                                ))}
                            </Pie>
                            <Tooltip
                                contentStyle={{
                                    backgroundColor: '#18181b',
                                    borderColor: '#27272a',
                                    borderRadius: '12px',
                                    color: '#f4f4f5',
                                    fontSize: '12px',
                                }}
                            />
                            <Legend wrapperStyle={{ fontSize: '11px', color: '#a1a1aa' }} />
                        </PieChart>
                    </ResponsiveContainer>
                ) : (
                    <div className="flex items-center justify-center h-full text-xs text-zinc-500">
                        No data yet
                    </div>
                )}
            </div>
        </div>
    );
}

export function TopLinksCard({ links }: { links: TopLinkStat[] }) {
    return (
        <div className="bg-[#121215] border border-zinc-800 rounded-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-zinc-800/80">
                <h3 className="text-sm font-semibold text-zinc-200">Top Performing Links</h3>
            </div>
            {links.length === 0 ? (
                <div className="px-6 py-10 text-center text-xs text-zinc-500">No links in this scope yet</div>
            ) : (
                <div className="divide-y divide-zinc-800/70">
                    {links.map((link) => (
                        <RouterLink
                            key={link.id}
                            to={`/stats/${link.short_code}`}
                            className="flex items-center justify-between gap-4 px-6 py-3 hover:bg-zinc-900/60 transition-colors group"
                        >
                            <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-2">
                                    <span className="font-mono text-xs font-semibold text-sky-400 group-hover:text-sky-300">
                                        /{link.short_code}
                                    </span>
                                    {link.title && (
                                        <span className="text-xs text-zinc-300 truncate">{link.title}</span>
                                    )}
                                </div>
                                <div className="text-[11px] text-zinc-500 truncate mt-0.5">{link.original_url}</div>
                            </div>
                            <div className="flex items-center gap-4 shrink-0 text-right">
                                <div>
                                    <div className="text-xs font-semibold text-zinc-100 tabular-nums">
                                        {link.period_clicks.toLocaleString()}
                                    </div>
                                    <div className="text-[10px] text-zinc-500">period</div>
                                </div>
                                <div className="hidden sm:block">
                                    <div className="text-xs text-zinc-400 tabular-nums">
                                        {link.clicks.toLocaleString()}
                                    </div>
                                    <div className="text-[10px] text-zinc-600">total</div>
                                </div>
                                <ArrowUpRight className="w-3.5 h-3.5 text-zinc-600 group-hover:text-sky-400 transition-colors" />
                            </div>
                        </RouterLink>
                    ))}
                </div>
            )}
        </div>
    );
}
