import { useState } from 'react';
import type { FormEvent } from 'react';
import { Layers, Link2, SlidersHorizontal, Sparkles } from 'lucide-react';
import { Button } from '../ui';

interface QuickShortenBarProps {
    onQuickShorten: (url: string) => Promise<boolean>;
    onOpenAdvanced: (prefillUrl: string) => void;
    onOpenBulkCreate: () => void;
    isCreating: boolean;
}

export function QuickShortenBar({
    onQuickShorten,
    onOpenAdvanced,
    onOpenBulkCreate,
    isCreating,
}: QuickShortenBarProps) {
    const [url, setUrl] = useState('');

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();
        const cleaned = url.trim();
        if (!cleaned) return;
        const ok = await onQuickShorten(cleaned);
        if (ok) setUrl('');
    };

    return (
        <form
            onSubmit={handleSubmit}
            className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 p-2 rounded-2xl bg-[#121215] border border-zinc-800 focus-within:border-sky-500/50 focus-within:ring-2 focus-within:ring-sky-500/15 transition-all shadow-lg shadow-black/20"
        >
            <div className="flex items-center gap-2.5 flex-1 min-w-0 px-3 py-1.5">
                <Link2 className="w-4 h-4 text-zinc-500 shrink-0" />
                <input
                    type="url"
                    value={url}
                    onChange={(e) => setUrl(e.target.value)}
                    placeholder="Paste a long URL to shorten instantly..."
                    aria-label="Destination URL"
                    required
                    className="w-full bg-transparent text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none"
                />
            </div>

            <div className="flex items-center gap-1.5 px-1 sm:px-0">
                <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    icon={<SlidersHorizontal className="w-3.5 h-3.5" />}
                    onClick={() => onOpenAdvanced(url.trim())}
                >
                    Advanced
                </Button>
                <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    icon={<Layers className="w-3.5 h-3.5" />}
                    onClick={onOpenBulkCreate}
                    className="hidden sm:inline-flex"
                >
                    Bulk
                </Button>
                <Button
                    type="submit"
                    size="md"
                    loading={isCreating}
                    icon={<Sparkles className="w-3.5 h-3.5" />}
                    className="flex-1 sm:flex-initial"
                >
                    Shorten
                </Button>
            </div>
        </form>
    );
}
