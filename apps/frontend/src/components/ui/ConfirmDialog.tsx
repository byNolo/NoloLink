import { createContext, useCallback, useContext, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { Button } from './Button';
import { Modal } from './Modal';

export interface ConfirmOptions {
    title: string;
    description?: string;
    confirmLabel?: string;
    cancelLabel?: string;
    variant?: 'danger' | 'primary';
}

type ConfirmFn = (options: ConfirmOptions) => Promise<boolean>;

const ConfirmContext = createContext<ConfirmFn | undefined>(undefined);

export function ConfirmProvider({ children }: { children: ReactNode }) {
    const [options, setOptions] = useState<ConfirmOptions | null>(null);
    const resolverRef = useRef<((value: boolean) => void) | null>(null);

    const confirm = useCallback<ConfirmFn>((opts) => {
        setOptions(opts);
        return new Promise<boolean>((resolve) => {
            resolverRef.current = resolve;
        });
    }, []);

    const handleClose = useCallback((result: boolean) => {
        const resolve = resolverRef.current;
        resolverRef.current = null;
        setOptions(null);
        resolve?.(result);
    }, []);

    return (
        <ConfirmContext.Provider value={confirm}>
            {children}
            <Modal
                open={options !== null}
                onClose={() => handleClose(false)}
                title={options?.title || 'Confirm action'}
                maxWidth="sm"
                footer={
                    <div className="flex items-center justify-end gap-2">
                        <Button variant="ghost" size="sm" onClick={() => handleClose(false)}>
                            {options?.cancelLabel || 'Cancel'}
                        </Button>
                        <Button
                            variant={options?.variant === 'danger' ? 'danger' : 'primary'}
                            size="sm"
                            onClick={() => handleClose(true)}
                        >
                            {options?.confirmLabel || 'Confirm'}
                        </Button>
                    </div>
                }
            >
                {options?.description && (
                    <p className="text-sm text-zinc-400 leading-relaxed">{options.description}</p>
                )}
            </Modal>
        </ConfirmContext.Provider>
    );
}

export function useConfirm(): ConfirmFn {
    const ctx = useContext(ConfirmContext);
    if (!ctx) {
        throw new Error('useConfirm must be used within a ConfirmProvider');
    }
    return ctx;
}
