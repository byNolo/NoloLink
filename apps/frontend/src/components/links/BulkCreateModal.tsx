import { useState } from 'react';
import type { Campaign } from '../../lib/api';
import { Button, Modal } from '../ui';

interface BulkCreateModalProps {
    open: boolean;
    campaigns: Campaign[];
    onClose: () => void;
    onCreateBulk: (urls: string[], campaignId?: number) => Promise<void>;
}

export function BulkCreateModal({ open, campaigns, onClose, onCreateBulk }: BulkCreateModalProps) {
    const [bulkUrls, setBulkUrls] = useState('');
    const [campaignId, setCampaignId] = useState<number | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const parsedUrls = bulkUrls
        .split('\n')
        .map((u) => u.trim())
        .filter(Boolean);

    const handleSubmit = async () => {
        if (parsedUrls.length === 0) return;
        setIsSubmitting(true);
        try {
            await onCreateBulk(parsedUrls, campaignId ?? undefined);
            setBulkUrls('');
            setCampaignId(null);
            onClose();
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <Modal
            open={open}
            onClose={onClose}
            title="Bulk Create Links"
            description="Paste one URL per line to shorten multiple links in a single batch."
            maxWidth="xl"
            footer={
                <div className="flex items-center justify-end gap-2">
                    <Button variant="ghost" onClick={onClose}>
                        Cancel
                    </Button>
                    <Button
                        loading={isSubmitting}
                        disabled={parsedUrls.length === 0}
                        onClick={() => void handleSubmit()}
                    >
                        Create {parsedUrls.length || ''} {parsedUrls.length === 1 ? 'Link' : 'Links'}
                    </Button>
                </div>
            }
        >
            <div className="space-y-4">
                <textarea
                    value={bulkUrls}
                    onChange={(e) => setBulkUrls(e.target.value)}
                    placeholder={'https://example.com/page-1\nhttps://example.com/page-2'}
                    rows={9}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-3 text-sm font-mono text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-sky-500/60"
                />

                {campaigns.length > 0 && (
                    <div>
                        <label className="block text-xs font-medium text-zinc-400 mb-1.5">
                            Assign to Campaign (Optional)
                        </label>
                        <select
                            value={campaignId ?? ''}
                            onChange={(e) => setCampaignId(e.target.value ? Number(e.target.value) : null)}
                            className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3.5 py-2.5 text-sm text-zinc-100 focus:outline-none focus:border-sky-500/60"
                        >
                            <option value="">No Campaign</option>
                            {campaigns.map((c) => (
                                <option key={c.id} value={c.id}>
                                    {c.name}
                                </option>
                            ))}
                        </select>
                    </div>
                )}
            </div>
        </Modal>
    );
}
