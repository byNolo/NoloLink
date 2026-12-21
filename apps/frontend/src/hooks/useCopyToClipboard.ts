import { useCallback, useEffect, useRef, useState } from 'react';
import { useOptionalToast } from '../components/ui/Toast';

export function useCopyToClipboard(resetMs = 1800) {
    const toast = useOptionalToast();
    const [copiedKey, setCopiedKey] = useState<string | null>(null);
    const timerRef = useRef<number | null>(null);

    useEffect(() => {
        return () => {
            if (timerRef.current !== null) {
                window.clearTimeout(timerRef.current);
            }
        };
    }, []);

    const copy = useCallback(
        async (text: string, key = 'default', toastMessage?: string) => {
            try {
                await navigator.clipboard.writeText(text);
                setCopiedKey(key);
                if (toastMessage) toast?.success(toastMessage);
                if (timerRef.current !== null) window.clearTimeout(timerRef.current);
                timerRef.current = window.setTimeout(() => setCopiedKey(null), resetMs);
                return true;
            } catch {
                toast?.error('Failed to copy to clipboard');
                return false;
            }
        },
        [resetMs, toast]
    );

    return { copiedKey, copy };
}
