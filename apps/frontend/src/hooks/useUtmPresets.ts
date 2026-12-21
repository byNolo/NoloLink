import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { createUtmPreset, deleteUtmPreset, fetchUtmPresets, updateUtmPreset } from '../lib/api';
import type { UtmPreset, UtmPresetInput } from '../lib/api';

export function useUtmPresets(enabled = true) {
    const { token, isAuthenticated, currentOrg } = useAuth();
    const [presets, setPresets] = useState<UtmPreset[]>([]);
    const [isLoading, setIsLoading] = useState(false);

    const orgId = currentOrg?.org_id ?? null;

    const reload = useCallback(async () => {
        if (!enabled || !isAuthenticated || !orgId) {
            setPresets([]);
            return;
        }
        setIsLoading(true);
        try {
            const data = await fetchUtmPresets(token);
            setPresets(data);
        } catch (err) {
            console.error('Failed to load UTM presets', err);
        } finally {
            setIsLoading(false);
        }
    }, [enabled, isAuthenticated, orgId, token]);

    useEffect(() => {
        void reload();
    }, [reload]);

    const addPreset = useCallback(
        async (data: UtmPresetInput) => {
            const created = await createUtmPreset(token, data);
            setPresets((prev) => [...prev, created].sort((a, b) => a.name.localeCompare(b.name)));
            return created;
        },
        [token]
    );

    const editPreset = useCallback(
        async (id: number, data: Partial<UtmPresetInput>) => {
            const updated = await updateUtmPreset(token, id, data);
            setPresets((prev) =>
                prev.map((p) => (p.id === id ? updated : p)).sort((a, b) => a.name.localeCompare(b.name))
            );
            return updated;
        },
        [token]
    );

    const removePreset = useCallback(
        async (id: number) => {
            await deleteUtmPreset(token, id);
            setPresets((prev) => prev.filter((p) => p.id !== id));
        },
        [token]
    );

    return {
        presets,
        isLoading,
        reload,
        addPreset,
        editPreset,
        removePreset,
    };
}
