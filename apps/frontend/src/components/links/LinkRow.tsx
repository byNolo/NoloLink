import { useState } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import {
    BarChart2,
    Check,
    Clock,
    Copy,
    ExternalLink,
    Globe,
    KeyRound,
    Lock,
    MousePointerClick,
    Pencil,
    QrCode,
    Trash2,
} from 'lucide-react';
import type { Campaign, Link } from '../../lib/api';
import {
    buildShortUrl,
    formatShortDisplay,
    getFaviconUrl,
    isExpired,
    isExpiringSoon,
    parseUtcDate,
} from '../../lib/urls';
import { Badge } from '../ui';

interface LinkRowProps {
    link: Link;
    campaign?: Campaign;
    selected: boolean;
    copied: boolean;
    onToggleSelect: (id: number) => void;
    onCopy: (shortUrl: string, key: string) => void;
    onEdit: (link: Link) => void;
    onDelete: (link: Link) => void;
    onShowQr: (link: Link) => void;
    onFilterCampaign: (campaignId: number) => void;
    onFilterTag: (tag: string) => void;
}

export function LinkRow({
    link,
    campaign,
    selected,
    copied,
    onToggleSelect,
    onCopy,
    onEdit,
    onDelete,
    onShowQr,
    onFilterCampaign,
    onFilterTag,
}: LinkRowProps) {
    const [faviconFailed, setFaviconFailed] = useState(false);

    const shortUrl = buildShortUrl(link.short_code);
    const shortDisplay = formatShortDisplay(link.short_code);
    const faviconUrl = faviconFailed ? null : getFaviconUrl(link.original_url);
    const expired = isExpired(link.expires_at);
    const expiringSoon = !expired && isExpiringSoon(link.expires_at);
    const expiryDate = parseUtcDate(link.expires_at);
    const hasUtm = Boolean(
        link.utm_source || link.utm_medium || link.utm_campaign || link.utm_term || link.utm_content
    );
    const parsedTags = link.tags
        ? link.tags
              .split(',')
              .map((t) => t.trim())
              .filter(Boolean)
        : [];

    return (
        <div
            className={`group flex flex-col sm:flex-row sm:items-center gap-3 px-4 py-3.5 border-b border-zinc-800/70 last:border-b-0 transition-colors ${
                selected
                    ? 'bg-sky-500/5 hover:bg-sky-500/8'
                    : 'hover:bg-zinc-900/60'
            } ${!link.is_active ? 'opacity-70' : ''}`}
        >
            {/* Left: Checkbox + Favicon + Details */}
            <div className="flex items-start sm:items-center gap-3 flex-1 min-w-0">
                <button
                    type="button"
                    onClick={() => onToggleSelect(link.id)}
                    aria-label={`Select ${link.short_code}`}
                    className={`mt-1 sm:mt-0 w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                        selected
                            ? 'bg-sky-500 border-sky-500 text-white'
                            : 'bg-zinc-950 border-zinc-700 hover:border-zinc-500'
                    }`}
                >
                    {selected && <Check className="w-3 h-3 stroke-[3]" />}
                </button>

                <div className="w-8 h-8 rounded-lg bg-zinc-900 border border-zinc-800 flex items-center justify-center shrink-0 overflow-hidden">
                    {faviconUrl ? (
                        <img
                            src={faviconUrl}
                            alt=""
                            className="w-4 h-4 rounded-xs"
                            loading="lazy"
                            onError={() => setFaviconFailed(true)}
                        />
                    ) : (
                        <Globe className="w-4 h-4 text-zinc-500" />
                    )}
                </div>

                <div className="flex-1 min-w-0 space-y-1">
                    {/* Line 1: Short link + copy + title + status/security badges */}
                    <div className="flex items-center gap-2 flex-wrap">
                        <a
                            href={shortUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="font-mono text-sm font-semibold text-sky-400 hover:text-sky-300 transition-colors inline-flex items-center gap-1"
                        >
                            <span>{shortDisplay}</span>
                            <ExternalLink className="w-3 h-3 opacity-0 group-hover:opacity-70 transition-opacity" />
                        </a>

                        <button
                            type="button"
                            onClick={() => onCopy(shortUrl, `link-${link.id}`)}
                            title="Copy short URL"
                            aria-label={`Copy ${link.short_code}`}
                            className="p-1 rounded-md text-zinc-500 hover:text-zinc-100 hover:bg-zinc-800 transition-colors cursor-pointer"
                        >
                            {copied ? (
                                <Check className="w-3.5 h-3.5 text-emerald-400" />
                            ) : (
                                <Copy className="w-3.5 h-3.5" />
                            )}
                        </button>

                        {link.title && (
                            <span className="text-sm font-medium text-zinc-200 truncate max-w-[200px]">
                                {link.title}
                            </span>
                        )}

                        {!link.is_active && (
                            <Badge variant="danger" size="xs">
                                Disabled
                            </Badge>
                        )}
                        {expired && (
                            <Badge variant="danger" size="xs" title={expiryDate?.toLocaleString()}>
                                <Clock className="w-2.5 h-2.5" />
                                Expired
                            </Badge>
                        )}
                        {expiringSoon && (
                            <Badge variant="warning" size="xs" title={`Expires ${expiryDate?.toLocaleString()}`}>
                                <Clock className="w-2.5 h-2.5" />
                                Expiring
                            </Badge>
                        )}
                        {link.has_password && (
                            <Badge variant="amber" size="xs">
                                <Lock className="w-2.5 h-2.5" />
                                Password
                            </Badge>
                        )}
                        {link.require_login && (
                            <Badge variant="purple" size="xs">
                                <KeyRound className="w-2.5 h-2.5" />
                                KeyN
                            </Badge>
                        )}
                        {hasUtm && (
                            <Badge variant="brand" size="xs">
                                UTM
                            </Badge>
                        )}
                        {link.redirect_type && link.redirect_type !== 302 && (
                            <Badge variant="default" size="xs">
                                {link.redirect_type}
                            </Badge>
                        )}
                        {campaign && (
                            <button
                                type="button"
                                onClick={() => onFilterCampaign(campaign.id)}
                                className="cursor-pointer"
                                title={`Filter by ${campaign.name}`}
                            >
                                <Badge variant="default" size="xs" dotColor={campaign.color || '#38bdf8'}>
                                    {campaign.name}
                                </Badge>
                            </button>
                        )}
                    </div>

                    {/* Line 2: Destination URL + Tags */}
                    <div className="flex items-center gap-2 flex-wrap min-w-0">
                        <span
                            className="text-xs text-zinc-500 truncate max-w-full sm:max-w-[360px] lg:max-w-[460px]"
                            title={link.original_url}
                        >
                            {link.original_url}
                        </span>
                        {parsedTags.map((tag) => (
                            <button
                                key={tag}
                                type="button"
                                onClick={() => onFilterTag(tag)}
                                className="px-1.5 py-0.5 rounded bg-zinc-800/70 hover:bg-zinc-700/80 text-[10px] text-zinc-400 hover:text-zinc-200 border border-zinc-700/50 transition-colors cursor-pointer"
                            >
                                #{tag}
                            </button>
                        ))}
                    </div>
                </div>
            </div>

            {/* Right: Clicks pill + Row actions */}
            <div className="flex items-center justify-between sm:justify-end gap-3 pl-7 sm:pl-0 shrink-0">
                <RouterLink
                    to={`/stats/${link.short_code}`}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-zinc-900 border border-zinc-800 hover:border-sky-500/30 text-xs font-medium text-zinc-200 hover:text-sky-400 transition-colors"
                    title="View analytics"
                >
                    <MousePointerClick className="w-3.5 h-3.5 text-zinc-500" />
                    <span className="tabular-nums">{link.clicks.toLocaleString()}</span>
                </RouterLink>

                <div className="flex items-center gap-0.5">
                    <button
                        type="button"
                        onClick={() => onShowQr(link)}
                        title="QR Code"
                        aria-label={`QR Code for ${link.short_code}`}
                        className="p-1.5 rounded-lg text-zinc-500 hover:text-zinc-100 hover:bg-zinc-800 transition-colors cursor-pointer"
                    >
                        <QrCode className="w-4 h-4" />
                    </button>
                    <RouterLink
                        to={`/stats/${link.short_code}`}
                        title="Analytics"
                        aria-label={`Stats for ${link.short_code}`}
                        className="p-1.5 rounded-lg text-zinc-500 hover:text-emerald-400 hover:bg-emerald-500/10 transition-colors"
                    >
                        <BarChart2 className="w-4 h-4" />
                    </RouterLink>
                    <button
                        type="button"
                        onClick={() => onEdit(link)}
                        title="Edit link"
                        aria-label={`Edit ${link.short_code}`}
                        className="p-1.5 rounded-lg text-zinc-500 hover:text-sky-400 hover:bg-sky-500/10 transition-colors cursor-pointer"
                    >
                        <Pencil className="w-4 h-4" />
                    </button>
                    <button
                        type="button"
                        onClick={() => onDelete(link)}
                        title="Delete link"
                        aria-label={`Delete ${link.short_code}`}
                        className="p-1.5 rounded-lg text-zinc-500 hover:text-red-400 hover:bg-red-500/10 transition-colors cursor-pointer"
                    >
                        <Trash2 className="w-4 h-4" />
                    </button>
                </div>
            </div>
        </div>
    );
}
