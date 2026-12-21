export function Skeleton({ className = '' }: { className?: string }) {
    return <div className={`animate-pulse rounded-lg bg-zinc-800/70 ${className}`} />;
}

export function LinkRowSkeleton() {
    return (
        <div className="flex items-center gap-4 px-4 py-3.5 border-b border-zinc-800/70 last:border-b-0">
            <Skeleton className="w-4 h-4 rounded shrink-0" />
            <Skeleton className="w-8 h-8 rounded-lg shrink-0" />
            <div className="flex-1 min-w-0 space-y-2">
                <div className="flex items-center gap-2">
                    <Skeleton className="h-4 w-44" />
                    <Skeleton className="h-4 w-16 rounded-full" />
                </div>
                <Skeleton className="h-3 w-72 max-w-full" />
            </div>
            <Skeleton className="h-6 w-16 rounded-full shrink-0 hidden sm:block" />
            <Skeleton className="h-7 w-24 rounded-lg shrink-0 hidden md:block" />
        </div>
    );
}

export function StatCardSkeleton() {
    return (
        <div className="bg-[#121215] border border-zinc-800 rounded-xl p-5 space-y-3">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-8 w-20" />
            <Skeleton className="h-3 w-32" />
        </div>
    );
}
