import { Pencil, X } from 'lucide-react';
import { Button } from '../ui';

interface BulkActionBarProps {
    count: number;
    onBulkEdit: () => void;
    onClear: () => void;
}

export function BulkActionBar({ count, onBulkEdit, onClear }: BulkActionBarProps) {
    if (count === 0) return null;

    return (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 flex items-center gap-4 px-5 py-2.5 rounded-2xl bg-[#18181b]/95 backdrop-blur-xs border border-zinc-700 shadow-2xl shadow-black/70 animate-fade-in">
            <span className="text-sm font-medium text-zinc-100 whitespace-nowrap">
                {count} selected
            </span>
            <div className="h-5 w-px bg-zinc-700" />
            <Button size="sm" icon={<Pencil className="w-3.5 h-3.5" />} onClick={onBulkEdit}>
                Bulk Edit
            </Button>
            <Button size="sm" variant="ghost" icon={<X className="w-3.5 h-3.5" />} onClick={onClear}>
                Clear
            </Button>
        </div>
    );
}
