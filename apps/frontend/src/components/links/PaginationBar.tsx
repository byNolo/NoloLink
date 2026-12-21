import { ChevronLeft, ChevronRight } from 'lucide-react';

interface PaginationBarProps {
    page: number;
    pageSize: number;
    total: number;
    onPageChange: (page: number) => void;
    onPageSizeChange: (size: number) => void;
}

export function PaginationBar({
    page,
    pageSize,
    total,
    onPageChange,
    onPageSizeChange,
}: PaginationBarProps) {
    if (total === 0) return null;

    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    const start = (page - 1) * pageSize + 1;
    const end = Math.min(total, page * pageSize);

    return (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-4 text-xs text-zinc-500">
            <div className="flex items-center gap-3">
                <span>
                    Showing <span className="text-zinc-200 font-medium">{start}–{end}</span> of{' '}
                    <span className="text-zinc-200 font-medium">{total}</span>
                </span>
                <select
                    value={pageSize}
                    onChange={(e) => onPageSizeChange(Number(e.target.value))}
                    aria-label="Links per page"
                    className="bg-[#121215] border border-zinc-800 rounded-lg px-2 py-1 text-xs text-zinc-300 focus:outline-none focus:border-sky-500/50 cursor-pointer"
                >
                    <option value={15}>15 / page</option>
                    <option value={25}>25 / page</option>
                    <option value={50}>50 / page</option>
                </select>
            </div>

            <div className="flex items-center gap-2">
                <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => onPageChange(page - 1)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#121215] border border-zinc-800 text-zinc-300 hover:border-zinc-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                >
                    <ChevronLeft className="w-3.5 h-3.5" />
                    Prev
                </button>
                <span className="px-2 text-zinc-400">
                    Page <span className="text-zinc-200 font-medium">{page}</span> / {totalPages}
                </span>
                <button
                    type="button"
                    disabled={page >= totalPages}
                    onClick={() => onPageChange(page + 1)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#121215] border border-zinc-800 text-zinc-300 hover:border-zinc-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                >
                    Next
                    <ChevronRight className="w-3.5 h-3.5" />
                </button>
            </div>
        </div>
    );
}
