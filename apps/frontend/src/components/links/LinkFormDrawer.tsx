import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { BookmarkPlus, ChevronDown, Lock, Tags } from 'lucide-react';
import type {
    Campaign,
    CreateLinkData,
    Link,
    UpdateLinkData,
    UtmPreset,
    UtmPresetInput,
} from '../../lib/api';
import { localDatetimeInputToIso, toLocalDatetimeInput } from '../../lib/urls';
import { Button, Drawer } from '../ui';

interface LinkFormDrawerProps {
    open: boolean;
    mode: 'create' | 'edit';
    editingLink?: Link | null;
    initialUrl?: string;
    defaultCampaignId?: number | null;
    campaigns: Campaign[];
    utmPresets: UtmPreset[];
    onClose: () => void;
    onCreate: (originalUrl: string, shortCode: string | undefined, extra: CreateLinkData) => Promise<void>;
    onUpdate: (linkId: number, data: UpdateLinkData) => Promise<void>;
    onCreatePreset: (preset: UtmPresetInput) => Promise<UtmPreset>;
    onOpenManagePresets: () => void;
}

const inputCls =
    'w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3.5 py-2.5 text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-sky-500/60 focus:ring-1 focus:ring-sky-500/30 transition-colors';

const labelCls = 'block text-xs font-medium text-zinc-400 mb-1.5';

export function LinkFormDrawer({
    open,
    mode,
    editingLink = null,
    initialUrl = '',
    defaultCampaignId = null,
    campaigns,
    utmPresets,
    onClose,
    onCreate,
    onUpdate,
    onCreatePreset,
    onOpenManagePresets,
}: LinkFormDrawerProps) {
    const [url, setUrl] = useState('');
    const [slug, setSlug] = useState('');
    const [title, setTitle] = useState('');
    const [tags, setTags] = useState('');
    const [campaignId, setCampaignId] = useState<number | null>(null);
    const [redirectType, setRedirectType] = useState(302);
    const [isActive, setIsActive] = useState(true);
    const [trackActivity, setTrackActivity] = useState(true);

    const [password, setPassword] = useState('');
    const [clearPassword, setClearPassword] = useState(false);
    const [requireLogin, setRequireLogin] = useState(false);
    const [allowedEmails, setAllowedEmails] = useState('');
    const [expiresAt, setExpiresAt] = useState('');

    const [utmSource, setUtmSource] = useState('');
    const [utmMedium, setUtmMedium] = useState('');
    const [utmCampaign, setUtmCampaign] = useState('');
    const [utmTerm, setUtmTerm] = useState('');
    const [utmContent, setUtmContent] = useState('');

    const [showAccess, setShowAccess] = useState(false);
    const [showUtm, setShowUtm] = useState(false);
    const [showSavePreset, setShowSavePreset] = useState(false);
    const [newPresetName, setNewPresetName] = useState('');
    const [savingPreset, setSavingPreset] = useState(false);

    const [isSubmitting, setIsSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (!open) return;
        setError(null);
        setShowSavePreset(false);
        setNewPresetName('');
        setClearPassword(false);
        setPassword('');

        if (mode === 'edit' && editingLink) {
            setUrl(editingLink.original_url);
            setSlug(editingLink.short_code);
            setTitle(editingLink.title || '');
            setTags(editingLink.tags || '');
            setCampaignId(editingLink.campaign_id ?? null);
            setRedirectType(editingLink.redirect_type || 302);
            setIsActive(editingLink.is_active);
            setTrackActivity(editingLink.track_activity);
            setRequireLogin(editingLink.require_login);
            setAllowedEmails(editingLink.allowed_emails || '');
            setExpiresAt(toLocalDatetimeInput(editingLink.expires_at));
            setUtmSource(editingLink.utm_source || '');
            setUtmMedium(editingLink.utm_medium || '');
            setUtmCampaign(editingLink.utm_campaign || '');
            setUtmTerm(editingLink.utm_term || '');
            setUtmContent(editingLink.utm_content || '');
            setShowAccess(
                Boolean(editingLink.has_password || editingLink.require_login || editingLink.expires_at)
            );
            setShowUtm(
                Boolean(
                    editingLink.utm_source ||
                        editingLink.utm_medium ||
                        editingLink.utm_campaign ||
                        editingLink.utm_term ||
                        editingLink.utm_content
                )
            );
        } else {
            setUrl(initialUrl);
            setSlug('');
            setTitle('');
            setTags('');
            setCampaignId(defaultCampaignId);
            setRedirectType(302);
            setIsActive(true);
            setTrackActivity(true);
            setRequireLogin(false);
            setAllowedEmails('');
            setExpiresAt('');
            setUtmSource('');
            setUtmMedium('');
            setUtmCampaign('');
            setUtmTerm('');
            setUtmContent('');
            setShowAccess(false);
            setShowUtm(false);
        }
    }, [open, mode, editingLink, initialUrl, defaultCampaignId]);

    const applyPreset = (presetId: string) => {
        if (!presetId) return;
        const preset = utmPresets.find((p) => String(p.id) === presetId);
        if (!preset) return;
        setUtmSource(preset.utm_source || '');
        setUtmMedium(preset.utm_medium || '');
        setUtmCampaign(preset.utm_campaign || '');
        setUtmTerm(preset.utm_term || '');
        setUtmContent(preset.utm_content || '');
        setShowUtm(true);
    };

    const hasAnyUtm = Boolean(
        utmSource.trim() || utmMedium.trim() || utmCampaign.trim() || utmTerm.trim() || utmContent.trim()
    );

    const handleSaveAsPreset = async () => {
        if (!newPresetName.trim() || !hasAnyUtm) return;
        setSavingPreset(true);
        setError(null);
        try {
            await onCreatePreset({
                name: newPresetName.trim(),
                utm_source: utmSource.trim() || undefined,
                utm_medium: utmMedium.trim() || undefined,
                utm_campaign: utmCampaign.trim() || undefined,
                utm_term: utmTerm.trim() || undefined,
                utm_content: utmContent.trim() || undefined,
            });
            setNewPresetName('');
            setShowSavePreset(false);
        } catch (err: any) {
            setError(err?.message || 'Failed to save UTM preset');
        } finally {
            setSavingPreset(false);
        }
    };

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();
        setIsSubmitting(true);
        setError(null);

        try {
            const expiresIso = localDatetimeInputToIso(expiresAt);
            if (mode === 'edit' && editingLink) {
                await onUpdate(editingLink.id, {
                    original_url: url.trim(),
                    short_code: slug.trim() !== editingLink.short_code ? slug.trim() : undefined,
                    title: title.trim() || undefined,
                    tags: tags.trim() || undefined,
                    campaign_id: campaignId === null ? -1 : campaignId,
                    redirect_type: redirectType,
                    is_active: isActive,
                    track_activity: trackActivity,
                    password: clearPassword ? '' : password || undefined,
                    require_login: requireLogin,
                    allowed_emails: allowedEmails.trim() || undefined,
                    expires_at: expiresIso,
                    utm_source: utmSource.trim() || undefined,
                    utm_medium: utmMedium.trim() || undefined,
                    utm_campaign: utmCampaign.trim() || undefined,
                    utm_term: utmTerm.trim() || undefined,
                    utm_content: utmContent.trim() || undefined,
                });
            } else {
                await onCreate(url.trim(), slug.trim() || undefined, {
                    title: title.trim() || undefined,
                    tags: tags.trim() || undefined,
                    campaign_id: campaignId ?? undefined,
                    redirect_type: redirectType,
                    track_activity: trackActivity,
                    password: password || undefined,
                    require_login: requireLogin,
                    allowed_emails: allowedEmails.trim() || undefined,
                    expires_at: expiresIso,
                    utm_source: utmSource.trim() || undefined,
                    utm_medium: utmMedium.trim() || undefined,
                    utm_campaign: utmCampaign.trim() || undefined,
                    utm_term: utmTerm.trim() || undefined,
                    utm_content: utmContent.trim() || undefined,
                });
            }
            onClose();
        } catch (err: any) {
            setError(err?.message || `Failed to ${mode} link`);
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <Drawer
            open={open}
            onClose={onClose}
            title={mode === 'edit' ? 'Edit Link' : 'New Link'}
            description={
                mode === 'edit' && editingLink
                    ? `Updating /${editingLink.short_code}`
                    : 'Configure destination, security rules, and UTM tracking.'
            }
            width="lg"
            footer={
                <div className="flex items-center justify-end gap-2.5">
                    <Button variant="ghost" onClick={onClose}>
                        Cancel
                    </Button>
                    <Button type="submit" form="link-form-drawer" loading={isSubmitting}>
                        {mode === 'edit' ? 'Save Changes' : 'Create Link'}
                    </Button>
                </div>
            }
        >
            <form id="link-form-drawer" onSubmit={handleSubmit} className="space-y-5">
                {error && (
                    <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/25 text-xs text-red-300">
                        {error}
                    </div>
                )}

                {/* Primary Fields */}
                <div className="space-y-4">
                    <div>
                        <label htmlFor="drawer-url" className={labelCls}>
                            Destination URL
                        </label>
                        <input
                            id="drawer-url"
                            type="url"
                            value={url}
                            onChange={(e) => setUrl(e.target.value)}
                            placeholder="https://example.com/your-long-url"
                            required
                            className={inputCls}
                        />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                        <div>
                            <label htmlFor="drawer-slug" className={labelCls}>
                                Custom Alias {mode === 'create' && <span className="text-zinc-600">(Optional)</span>}
                            </label>
                            <div className="flex">
                                <span className="inline-flex items-center px-3 rounded-l-xl bg-zinc-900 border border-r-0 border-zinc-800 text-zinc-500 text-sm font-mono">
                                    /
                                </span>
                                <input
                                    id="drawer-slug"
                                    type="text"
                                    value={slug}
                                    onChange={(e) => setSlug(e.target.value)}
                                    placeholder="my-link"
                                    required={mode === 'edit'}
                                    className={`${inputCls} rounded-l-none font-mono`}
                                />
                            </div>
                        </div>

                        <div>
                            <label htmlFor="drawer-title" className={labelCls}>
                                Title <span className="text-zinc-600">(Optional)</span>
                            </label>
                            <input
                                id="drawer-title"
                                type="text"
                                value={title}
                                onChange={(e) => setTitle(e.target.value)}
                                placeholder="Campaign landing page"
                                className={inputCls}
                            />
                        </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                        <div>
                            <label htmlFor="drawer-campaign" className={labelCls}>
                                Campaign
                            </label>
                            <select
                                id="drawer-campaign"
                                value={campaignId ?? ''}
                                onChange={(e) => setCampaignId(e.target.value ? Number(e.target.value) : null)}
                                className={inputCls}
                            >
                                <option value="">No Campaign</option>
                                {campaigns.map((c) => (
                                    <option key={c.id} value={c.id}>
                                        {c.name}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <label htmlFor="drawer-redirect" className={labelCls}>
                                Redirect Status
                            </label>
                            <select
                                id="drawer-redirect"
                                value={redirectType}
                                onChange={(e) => setRedirectType(Number(e.target.value))}
                                className={inputCls}
                            >
                                <option value={302}>302 Found (Temporary)</option>
                                <option value={301}>301 Moved Permanently</option>
                                <option value={307}>307 Temporary Redirect</option>
                                <option value={308}>308 Permanent Redirect</option>
                            </select>
                        </div>
                    </div>

                    <div>
                        <label htmlFor="drawer-tags" className={labelCls}>
                            Tags <span className="text-zinc-600">(Comma separated)</span>
                        </label>
                        <input
                            id="drawer-tags"
                            type="text"
                            value={tags}
                            onChange={(e) => setTags(e.target.value)}
                            placeholder="launch, social, docs"
                            className={inputCls}
                        />
                    </div>

                    {mode === 'edit' && (
                        <label className="flex items-center justify-between p-3 rounded-xl bg-zinc-950 border border-zinc-800 cursor-pointer">
                            <div>
                                <div className="text-sm font-medium text-zinc-200">Active</div>
                                <div className="text-xs text-zinc-500">Disabled links show an error page to visitors.</div>
                            </div>
                            <input
                                type="checkbox"
                                checked={isActive}
                                onChange={(e) => setIsActive(e.target.checked)}
                                className="w-4 h-4 accent-sky-500"
                            />
                        </label>
                    )}

                    <label className="flex items-center justify-between p-3 rounded-xl bg-zinc-950 border border-zinc-800 cursor-pointer">
                        <div>
                            <div className="text-sm font-medium text-zinc-200">Detailed Analytics</div>
                            <div className="text-xs text-zinc-500">Track countries, referrers, devices, and browsers.</div>
                        </div>
                        <input
                            type="checkbox"
                            checked={trackActivity}
                            onChange={(e) => setTrackActivity(e.target.checked)}
                            className="w-4 h-4 accent-sky-500"
                        />
                    </label>
                </div>

                {/* Access Control Section */}
                <div className="rounded-xl border border-zinc-800 overflow-hidden">
                    <button
                        type="button"
                        onClick={() => setShowAccess((prev) => !prev)}
                        className="w-full flex items-center justify-between px-4 py-3 bg-zinc-900/50 hover:bg-zinc-900 transition-colors cursor-pointer"
                    >
                        <span className="inline-flex items-center gap-2 text-sm font-medium text-zinc-200">
                            <Lock className="w-4 h-4 text-amber-400" />
                            Access Control &amp; Expiration
                        </span>
                        <ChevronDown className={`w-4 h-4 text-zinc-500 transition-transform ${showAccess ? 'rotate-180' : ''}`} />
                    </button>

                    {showAccess && (
                        <div className="p-4 space-y-4 border-t border-zinc-800/80">
                            <div>
                                <label htmlFor="drawer-password" className={labelCls}>
                                    Password {mode === 'edit' && editingLink?.has_password ? '(Set — leave blank to keep)' : '(Optional)'}
                                </label>
                                <input
                                    id="drawer-password"
                                    type="password"
                                    value={password}
                                    disabled={clearPassword}
                                    onChange={(e) => setPassword(e.target.value)}
                                    placeholder="Leave empty for no password"
                                    className={`${inputCls} disabled:opacity-50`}
                                />
                                {mode === 'edit' && editingLink?.has_password && (
                                    <label className="mt-2 inline-flex items-center gap-2 text-xs text-zinc-400 cursor-pointer">
                                        <input
                                            type="checkbox"
                                            checked={clearPassword}
                                            onChange={(e) => setClearPassword(e.target.checked)}
                                            className="w-3.5 h-3.5 accent-red-500"
                                        />
                                        Remove existing password
                                    </label>
                                )}
                            </div>

                            <label className="flex items-center gap-2.5 text-sm text-zinc-300 cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={requireLogin}
                                    onChange={(e) => setRequireLogin(e.target.checked)}
                                    className="w-4 h-4 accent-sky-500"
                                />
                                Require KeyN Login
                            </label>

                            {requireLogin && (
                                <div>
                                    <label htmlFor="drawer-emails" className={labelCls}>
                                        Allowed Emails <span className="text-zinc-600">(Optional, comma separated)</span>
                                    </label>
                                    <input
                                        id="drawer-emails"
                                        type="text"
                                        value={allowedEmails}
                                        onChange={(e) => setAllowedEmails(e.target.value)}
                                        placeholder="alice@example.com, bob@example.com"
                                        className={inputCls}
                                    />
                                </div>
                            )}

                            <div>
                                <div className="flex items-center justify-between mb-1.5">
                                    <label htmlFor="drawer-expires" className="text-xs font-medium text-zinc-400">
                                        Expiration Date <span className="text-zinc-600">(Local time)</span>
                                    </label>
                                    {expiresAt && (
                                        <button
                                            type="button"
                                            onClick={() => setExpiresAt('')}
                                            className="text-xs text-sky-400 hover:text-sky-300 cursor-pointer"
                                        >
                                            Clear
                                        </button>
                                    )}
                                </div>
                                <input
                                    id="drawer-expires"
                                    type="datetime-local"
                                    value={expiresAt}
                                    onChange={(e) => setExpiresAt(e.target.value)}
                                    className={inputCls}
                                />
                            </div>
                        </div>
                    )}
                </div>

                {/* UTM Parameters Section */}
                <div className="rounded-xl border border-zinc-800 overflow-hidden">
                    <button
                        type="button"
                        onClick={() => setShowUtm((prev) => !prev)}
                        className="w-full flex items-center justify-between px-4 py-3 bg-zinc-900/50 hover:bg-zinc-900 transition-colors cursor-pointer"
                    >
                        <span className="inline-flex items-center gap-2 text-sm font-medium text-zinc-200">
                            <Tags className="w-4 h-4 text-sky-400" />
                            UTM Parameters
                        </span>
                        <ChevronDown className={`w-4 h-4 text-zinc-500 transition-transform ${showUtm ? 'rotate-180' : ''}`} />
                    </button>

                    {showUtm && (
                        <div className="p-4 space-y-4 border-t border-zinc-800/80">
                            {/* Saved Preset Picker */}
                            <div className="space-y-2">
                                <div className="flex items-center justify-between gap-2">
                                    <label htmlFor="utm-preset-select" className="text-xs font-medium text-zinc-400">
                                        Saved UTM Preset
                                    </label>
                                    <div className="flex items-center gap-2">
                                        {hasAnyUtm && (
                                            <button
                                                type="button"
                                                onClick={() => setShowSavePreset((p) => !p)}
                                                className="inline-flex items-center gap-1 text-xs text-sky-400 hover:text-sky-300 cursor-pointer"
                                            >
                                                <BookmarkPlus className="w-3.5 h-3.5" />
                                                Save as preset
                                            </button>
                                        )}
                                        <button
                                            type="button"
                                            onClick={onOpenManagePresets}
                                            className="text-xs text-zinc-500 hover:text-zinc-300 cursor-pointer"
                                        >
                                            Manage
                                        </button>
                                    </div>
                                </div>

                                <select
                                    id="utm-preset-select"
                                    defaultValue=""
                                    onChange={(e) => {
                                        applyPreset(e.target.value);
                                        e.target.value = '';
                                    }}
                                    className={inputCls}
                                >
                                    <option value="">Apply a saved preset...</option>
                                    {utmPresets.map((p) => (
                                        <option key={p.id} value={p.id}>
                                            {p.name}
                                        </option>
                                    ))}
                                </select>

                                {showSavePreset && (
                                    <div className="flex items-center gap-2 pt-1">
                                        <input
                                            type="text"
                                            value={newPresetName}
                                            onChange={(e) => setNewPresetName(e.target.value)}
                                            placeholder="Preset name (e.g. Discord Launch)"
                                            className={`${inputCls} py-2`}
                                        />
                                        <Button
                                            size="sm"
                                            loading={savingPreset}
                                            disabled={!newPresetName.trim()}
                                            onClick={() => void handleSaveAsPreset()}
                                        >
                                            Save
                                        </Button>
                                    </div>
                                )}
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <div>
                                    <label className={labelCls}>Source</label>
                                    <input
                                        type="text"
                                        value={utmSource}
                                        onChange={(e) => setUtmSource(e.target.value)}
                                        placeholder="google, newsletter"
                                        className={inputCls}
                                    />
                                </div>
                                <div>
                                    <label className={labelCls}>Medium</label>
                                    <input
                                        type="text"
                                        value={utmMedium}
                                        onChange={(e) => setUtmMedium(e.target.value)}
                                        placeholder="cpc, email, social"
                                        className={inputCls}
                                    />
                                </div>
                                <div>
                                    <label className={labelCls}>Campaign</label>
                                    <input
                                        type="text"
                                        value={utmCampaign}
                                        onChange={(e) => setUtmCampaign(e.target.value)}
                                        placeholder="spring_launch"
                                        className={inputCls}
                                    />
                                </div>
                                <div>
                                    <label className={labelCls}>Term</label>
                                    <input
                                        type="text"
                                        value={utmTerm}
                                        onChange={(e) => setUtmTerm(e.target.value)}
                                        placeholder="keyword"
                                        className={inputCls}
                                    />
                                </div>
                                <div className="sm:col-span-2">
                                    <label className={labelCls}>Content</label>
                                    <input
                                        type="text"
                                        value={utmContent}
                                        onChange={(e) => setUtmContent(e.target.value)}
                                        placeholder="hero_button"
                                        className={inputCls}
                                    />
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </form>
        </Drawer>
    );
}
