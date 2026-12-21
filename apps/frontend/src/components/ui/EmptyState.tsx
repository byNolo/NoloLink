import type { ReactNode } from 'react';

interface EmptyStateProps {
    icon?: ReactNode;
    title: string;
    description?: string;
    action?: ReactNode;
}

export function EmptyState({ icon, title, description, action }: EmptyStateProps) {
    return (
        <div className="flex flex-col items-center justify-center py-16 px-6 text-center bg-[#121215] rounded-2xl border border-zinc-800 border-dashed">
            {icon && (
                <div className="w-12 h-12 rounded-xl bg-zinc-900 border border-zinc-800 flex items-center justify-center text-zinc-400 mb-4">
                    {icon}
                </div>
            )}
            <h3 className="text-sm font-semibold text-zinc-200">{title}</h3>
            {description && <p className="text-xs text-zinc-500 mt-1.5 max-w-sm leading-relaxed">{description}</p>}
            {action && <div className="mt-5">{action}</div>}
        </div>
    );
}
