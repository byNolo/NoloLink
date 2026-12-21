import type { HTMLAttributes, ReactNode } from 'react';

type BadgeVariant = 'default' | 'brand' | 'success' | 'warning' | 'danger' | 'purple' | 'amber';
type BadgeSize = 'xs' | 'sm';

interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
    variant?: BadgeVariant;
    size?: BadgeSize;
    dotColor?: string;
    children: ReactNode;
}

const variantClasses: Record<BadgeVariant, string> = {
    default: 'bg-zinc-800/80 text-zinc-300 border-zinc-700/70',
    brand: 'bg-sky-500/10 text-sky-400 border-sky-500/25',
    success: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/25',
    warning: 'bg-yellow-500/10 text-yellow-400 border-yellow-500/25',
    danger: 'bg-red-500/10 text-red-400 border-red-500/25',
    purple: 'bg-violet-500/10 text-violet-400 border-violet-500/25',
    amber: 'bg-amber-500/10 text-amber-400 border-amber-500/25',
};

const sizeClasses: Record<BadgeSize, string> = {
    xs: 'px-1.5 py-0.5 text-[10px] gap-1',
    sm: 'px-2 py-0.5 text-xs gap-1.5',
};

export function Badge({
    variant = 'default',
    size = 'sm',
    dotColor,
    className = '',
    children,
    ...props
}: BadgeProps) {
    return (
        <span
            className={`inline-flex items-center rounded-full border font-medium whitespace-nowrap ${variantClasses[variant]} ${sizeClasses[size]} ${className}`}
            {...props}
        >
            {dotColor && (
                <span
                    className="w-1.5 h-1.5 rounded-full shrink-0"
                    style={{ backgroundColor: dotColor }}
                />
            )}
            {children}
        </span>
    );
}
