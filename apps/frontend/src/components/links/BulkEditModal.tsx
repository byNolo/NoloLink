import { useState } from 'react';
import type { FormEvent } from 'react';
import type { Campaign, UpdateLinkData, UtmPreset } from '../../lib/api';
import { localDatetimeInputToIso } from '../../lib/urls';
import { Button, Modal, TriStateToggle } from '../ui';

interface BulkEditModalProps {
    open: boolean;
    count: number;
    campaigns: Campaign[];
    utmPresets: UtmPreset[];
    onClose: () => void;
    onApply: (data: Partial<UpdateLinkData>) => Promise<void>;
}

const inputCls =
    'w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3.5 py-2 text-sm text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-sky-500/60';

export function BulkEditModal({ open, count, campaigns, utmPresets, onClose, onApply }: BulkEditModalProps) {
    const [campaignId, setCampaignId] = useState<number | null>(null);
    const [tags, setTags] = useState('');
    const [isActive, setIsActive] = useState<boolean | null>(null);
    const [requireLogin, setRequireLogin] = useState<boolean | null>(null);
    const [trackActivity, setTrackActivity] = useState<boolean | null>(null);
    const [redirectType, setRedirectType] = useState<number | null>(null);
    const [expiresAt, setExpiresAt] = useState('');

    const [utmSource, setUtmSource] = useState('');
    const [utmMedium, setUtmMedium] = useState('');
    const [utmCampaign, setUtmCampaign] = useState('');
    const [utmTerm, setUtmTerm] = useState('');
    const [utmContent, setUtmContent] = useState('');

    const [saving, setSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const reset = () => {
        setCampaignId(null);
        setTags('');
        setIsActive(null);
        setRequireLogin(null);
        setTrackActivity(null);
        setRedirectType(null);
        setExpiresAt('');
        setUtmSource('');
        setUtmMedium('');
        setUtmCampaign('');
        setUtmTerm('');
        setUtmContent('');
        setError(null);
    };

    const applyPreset = (idStr: string) => {
        const preset = utmPresets.find((p) => String(p.id) === idStr);
        if (!preset) return;
        setUtmSource(preset.utm_source || '');
        setUtmMedium(preset.utm_medium || '');
        setUtmCampaign(preset.utm_campaign || '');
        setUtmTerm(preset.utm_term || '');
        setUtmContent(preset.utm_content || '');
    };

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();
        setSaving(true);
        setError(null);
        try {
            await onApply({
                campaign_id: campaignId === null ? undefined : campaignId,
                tags: tags.trim() || undefined,
                is_active: isActive === null ? undefined : isActive,
                require_login: requireLogin === null ? undefined : requireLogin,
                track_activity: trackActivity === null ? undefined : trackActivity,
                redirect_type: redirectType === null ? undefined : redirectType,
                expires_at: localDatetimeInputToIso(expiresAt),
                utm_source: utmSource.trim() || undefined,
                utm_medium: utmMedium.trim() || undefined,
                utm_campaign: utmCampaign.trim() || undefined,
                utm_term: utmTerm.trim() || undefined,
                utm_content: utmContent.trim() || undefined,
            });
            reset();
            onClose();
        } catch (err: any) {
            setError(err?.message || 'Failed to update selected links');
        } finally {
            setSaving(false);
        }
    };

    return (
        <Modal
            open={open}
            onClose={() => {
                reset();
                onClose();
            }}
            title={`Bulk Edit (${count} ${count === 1 ? 'link' : 'links'})`}
            description="Only fields you fill in will be updated."
            maxWidth="xl"
            footer={
                <div className="flex items-center justify-end gap-2">
                    <Button variant="ghost" onClick={onClose}>
                        Cancel
                    </Button>
                    <Button type="submit" form="bulk-edit-form" loading={saving}>
                        Update {count} Links
                    </Button>
                </div>
            }
        >
            <form id="bulk-edit-form" onSubmit={handleSubmit} className="space-y-5">
                {error && (
                    <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/25 text-xs text-red-300">
                        {error}
                    </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                        <label className="block text-xs font-medium text-zinc-400 mb-1.5">Campaign</label>
                        <select
                            value={campaignId === null ? '' : campaignId}
                            onChange={(e) => setCampaignId(e.target.value === '' ? null : Number(e.target.value))}
                            className={inputCls}
                        >
                            <option value="">No Change</option>
                            <option value={-1}>Clear Campaign</option>
                            {campaigns.map((c) => (
                                <option key={c.id} value={c.id}>
                                    {c.name}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div>
                        <label className="block text-xs font-medium text-zinc-400 mb-1.5">Redirect Type</label>
                        <select
                            value={redirectType === null ? '' : redirectType}
                            onChange={(e) => setRedirectType(e.target.value === '' ? null : Number(e.target.value))}
                            className={inputCls}
                        >
                            <option value="">No Change</option>
                            <option value={301}>301 Moved Permanently</option>
                            <option value={302}>302 Found (Temporary)</option>
                            <option value={307}>307 Temporary Redirect</option>
                            <option value={308}>308 Permanent Redirect</option>
                        </select>
                    </div>

                    <div>
                        <label className="block text-xs font-medium text-zinc-400 mb-1.5">Tags</label>
                        <input
                            type="text"
                            value={tags}
                            onChange={(e) => setTags(e.target.value)}
                            placeholder="No Change"
                            className={inputCls}
                        />
                    </div>

                    <div>
                        <label className="block text-xs font-medium text-zinc-400 mb-1.5">Expiration Date</label>
                        <input
                            type="datetime-local"
                            value={expiresAt}
                            onChange={(e) => setExpiresAt(e.target.value)}
                            className={inputCls}
                        />
                    </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-3 border-t border-zinc-800/80">
                    <TriStateToggle label="Active Status" value={isActive} onChange={setIsActive} />
                    <TriStateToggle label="Require Login" value={requireLogin} onChange={setRequireLogin} />
                    <TriStateToggle label="Track Activity" value={trackActivity} onChange={setTrackActivity} />
                </div>

                <div className="pt-3 border-t border-zinc-800/80 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-zinc-300 uppercase tracking-wider">UTM Parameters</span>
                        {utmPresets.length > 0 && (
                            <select
                                defaultValue=""
                                onChange={(e) => {
                                    applyPreset(e.target.value);
                                    e.target.value = '';
                                }}
                                className="bg-zinc-950 border border-zinc-800 rounded-lg px-2.5 py-1 text-xs text-zinc-300"
                            >
                                <option value="">Apply preset...</option>
                                {utmPresets.map((p) => (
                                    <option key={p.id} value={p.id}>
                                        {p.name}
                                    </option>
                                ))}
                            </select>
                        )}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <input type="text" value={utmSource} onChange={(e) => setUtmSource(e.target.value)} placeholder="utm_source (No Change)" className={inputCls} />
                        <input type="text" value={utmMedium} onChange={(e) => setUtmMedium(e.target.value)} placeholder="utm_medium (No Change)" className={inputCls} />
                        <input type="text" value={utmCampaign} onChange={(e) => setUtmCampaign(e.target.value)} placeholder="utm_campaign (No Change)" className={inputCls} />
                        <input type="text" value={utmTerm} onChange={(e) => setUtmTerm(e.target.value)} placeholder="utm_term (No Change)" className={inputCls} />
                        <input type="text" value={utmContent} onChange={(e) => setUtmContent(e.target.value)} placeholder="utm_content (No Change)" className={`${inputCls} sm:col-span-2`} />
                    </div>
                </div>
            </form>
        </Modal>
    );
}
