import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Loader2 } from 'lucide-react';

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'outline';
type ButtonSize = 'xs' | 'sm' | 'md' | 'lg';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
    variant?: ButtonVariant;
    size?: ButtonSize;
    loading?: boolean;
    icon?: ReactNode;
}

const variantClasses: Record<ButtonVariant, string> = {
    primary:
        'bg-linear-to-r from-sky-500 to-blue-600 hover:from-sky-400 hover:to-blue-500 text-white shadow-sm shadow-blue-950/50 border border-sky-400/20',
    secondary:
        'bg-zinc-800/90 hover:bg-zinc-700/90 text-zinc-100 border border-zinc-700/80',
    outline:
        'bg-transparent hover:bg-zinc-800/70 text-zinc-200 border border-zinc-700',
    ghost:
        'bg-transparent hover:bg-zinc-800/70 text-zinc-400 hover:text-zinc-100 border border-transparent',
    danger:
        'bg-red-500/10 hover:bg-red-500/20 text-red-400 hover:text-red-300 border border-red-500/25',
};

const sizeClasses: Record<ButtonSize, string> = {
    xs: 'px-2 py-1 text-xs gap-1 rounded-md',
    sm: 'px-3 py-1.5 text-xs gap-1.5 rounded-lg',
    md: 'px-4 py-2 text-sm gap-2 rounded-lg',
    lg: 'px-5 py-2.5 text-sm gap-2 rounded-xl',
};

export function Button({
    variant = 'primary',
    size = 'md',
    loading = false,
    icon,
    disabled,
    className = '',
    children,
    type = 'button',
    ...props
}: ButtonProps) {
    return (
        <button
            type={type}
            disabled={disabled || loading}
            className={`inline-flex items-center justify-center font-medium transition-all duration-150 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500/60 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950 ${variantClasses[variant]} ${sizeClasses[size]} ${className}`}
            {...props}
        >
            {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" /> : icon ? <span className="shrink-0">{icon}</span> : null}
            {children}
        </button>
    );
}
