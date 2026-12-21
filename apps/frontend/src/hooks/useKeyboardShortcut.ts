import { useEffect } from 'react';

interface ShortcutOptions {
    metaOrCtrl?: boolean;
    enabled?: boolean;
    ignoreInputs?: boolean;
}

export function useKeyboardShortcut(
    key: string,
    handler: (event: KeyboardEvent) => void,
    options: ShortcutOptions = {}
) {
    const { metaOrCtrl = false, enabled = true, ignoreInputs = true } = options;

    useEffect(() => {
        if (!enabled) return;

        const onKeyDown = (event: KeyboardEvent) => {
            if (metaOrCtrl && !(event.metaKey || event.ctrlKey)) return;
            if (!metaOrCtrl && (event.metaKey || event.ctrlKey || event.altKey)) return;

            if (!metaOrCtrl && ignoreInputs) {
                const target = event.target as HTMLElement | null;
                if (
                    target &&
                    (target.tagName === 'INPUT' ||
                        target.tagName === 'TEXTAREA' ||
                        target.tagName === 'SELECT' ||
                        target.isContentEditable)
                ) {
                    return;
                }
            }

            if (event.key.toLowerCase() === key.toLowerCase()) {
                event.preventDefault();
                handler(event);
            }
        };

        document.addEventListener('keydown', onKeyDown);
        return () => document.removeEventListener('keydown', onKeyDown);
    }, [key, handler, metaOrCtrl, enabled, ignoreInputs]);
}
