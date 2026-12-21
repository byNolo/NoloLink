import { useEffect } from 'react';
import type { ReactNode } from 'react';
import { X } from 'lucide-react';

type MaxWidth = 'sm' | 'md' | 'lg' | 'xl' | '2xl';

interface ModalProps {
    open: boolean;
    onClose: () => void;
    title: string;
    description?: string;
    maxWidth?: MaxWidth;
    footer?: ReactNode;
    children: ReactNode;
}

const maxWidthClasses: Record<MaxWidth, string> = {
    sm: 'max-w-sm',
    md: 'max-w-md',
    lg: 'max-w-lg',
    xl: 'max-w-xl',
    '2xl': 'max-w-2xl',
};

export function Modal({
    open,
    onClose,
    title,
    description,
    maxWidth = 'lg',
    footer,
    children,
}: ModalProps) {
    useEffect(() => {
        if (!open) return;
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') onClose();
        };
        document.addEventListener('keydown', onKeyDown);
        return () => document.removeEventListener('keydown', onKeyDown);
    }, [open, onClose]);

    if (!open) return null;

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs"
            role="dialog"
            aria-modal="true"
            aria-label={title}
            onMouseDown={(e) => {
                if (e.target === e.currentTarget) onClose();
            }}
        >
            <div
                className={`w-full ${maxWidthClasses[maxWidth]} bg-[#121215] border border-zinc-800 rounded-2xl shadow-2xl shadow-black/60 flex flex-col max-h-[90vh] animate-scale-in`}
            >
                <div className="flex items-start justify-between gap-4 px-6 py-4 border-b border-zinc-800/80 shrink-0">
                    <div className="min-w-0">
                        <h2 className="text-base font-semibold text-zinc-100">{title}</h2>
                        {description && <p className="text-xs text-zinc-400 mt-0.5">{description}</p>}
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close modal"
                        className="p-1.5 -mr-1.5 rounded-lg text-zinc-500 hover:text-zinc-200 hover:bg-zinc-800/80 transition-colors cursor-pointer"
                    >
                        <X className="w-4 h-4" />
                    </button>
                </div>

                <div className="px-6 py-5 overflow-y-auto flex-1">{children}</div>

                {footer && (
                    <div className="px-6 py-4 border-t border-zinc-800/80 bg-zinc-950/40 rounded-b-2xl shrink-0">
                        {footer}
                    </div>
                )}
            </div>
        </div>
    );
}
