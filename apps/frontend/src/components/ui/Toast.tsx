import { createContext, useCallback, useContext, useState } from 'react';
import type { ReactNode } from 'react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';

type ToastVariant = 'success' | 'error' | 'info';

interface ToastItem {
    id: number;
    message: string;
    variant: ToastVariant;
}

interface ToastContextValue {
    success: (message: string) => void;
    error: (message: string) => void;
    info: (message: string) => void;
}

const ToastContext = createContext<ToastContextValue | undefined>(undefined);

let nextToastId = 1;

export function ToastProvider({ children }: { children: ReactNode }) {
    const [toasts, setToasts] = useState<ToastItem[]>([]);

    const dismiss = useCallback((id: number) => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
    }, []);

    const push = useCallback(
        (message: string, variant: ToastVariant) => {
            const id = nextToastId++;
            setToasts((prev) => [...prev.slice(-4), { id, message, variant }]);
            window.setTimeout(() => {
                dismiss(id);
            }, 3200);
        },
        [dismiss]
    );

    const success = useCallback((message: string) => push(message, 'success'), [push]);
    const error = useCallback((message: string) => push(message, 'error'), [push]);
    const info = useCallback((message: string) => push(message, 'info'), [push]);

    const icons: Record<ToastVariant, ReactNode> = {
        success: <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />,
        error: <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />,
        info: <Info className="w-4 h-4 text-sky-400 shrink-0" />,
    };

    const borderColors: Record<ToastVariant, string> = {
        success: 'border-emerald-500/30',
        error: 'border-red-500/30',
        info: 'border-sky-500/30',
    };

    return (
        <ToastContext.Provider value={{ success, error, info }}>
            {children}
            <div
                className="fixed bottom-4 right-4 z-[60] flex flex-col gap-2 max-w-sm w-full pointer-events-none px-4 sm:px-0"
                aria-live="polite"
            >
                {toasts.map((toast) => (
                    <div
                        key={toast.id}
                        className={`pointer-events-auto flex items-center gap-3 px-4 py-3 rounded-xl bg-[#18181b] border ${borderColors[toast.variant]} shadow-xl shadow-black/50 text-sm text-zinc-100 animate-fade-in`}
                    >
                        {icons[toast.variant]}
                        <span className="flex-1 min-w-0">{toast.message}</span>
                        <button
                            type="button"
                            onClick={() => dismiss(toast.id)}
                            aria-label="Dismiss notification"
                            className="text-zinc-500 hover:text-zinc-200 transition-colors cursor-pointer"
                        >
                            <X className="w-3.5 h-3.5" />
                        </button>
                    </div>
                ))}
            </div>
        </ToastContext.Provider>
    );
}

export function useToast(): ToastContextValue {
    const ctx = useContext(ToastContext);
    if (!ctx) {
        throw new Error('useToast must be used within a ToastProvider');
    }
    return ctx;
}

export function useOptionalToast(): ToastContextValue | undefined {
    return useContext(ToastContext);
}
