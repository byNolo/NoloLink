import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { createCampaign, deleteCampaign, fetchCampaigns, updateCampaign } from '../lib/api';
import type { Campaign } from '../lib/api';

export function useCampaigns(enabled = true) {
    const { token, isAuthenticated, currentOrg } = useAuth();
    const [campaigns, setCampaigns] = useState<Campaign[]>([]);
    const [isLoading, setIsLoading] = useState(false);

    const orgId = currentOrg?.org_id ?? null;

    const reload = useCallback(async () => {
        if (!enabled || !isAuthenticated || !orgId) {
            setCampaigns([]);
            return;
        }
        setIsLoading(true);
        try {
            const data = await fetchCampaigns(token);
            setCampaigns(data);
        } catch (err) {
            console.error('Failed to load campaigns', err);
        } finally {
            setIsLoading(false);
        }
    }, [enabled, isAuthenticated, orgId, token]);

    useEffect(() => {
        void reload();
    }, [reload]);

    const addCampaign = useCallback(
        async (name: string, color?: string) => {
            const created = await createCampaign(token, name, color);
            setCampaigns((prev) => [...prev, created]);
            return created;
        },
        [token]
    );

    const editCampaign = useCallback(
        async (id: number, data: { name?: string; color?: string }) => {
            const updated = await updateCampaign(token, id, data);
            setCampaigns((prev) => prev.map((c) => (c.id === id ? updated : c)));
            return updated;
        },
        [token]
    );

    const removeCampaign = useCallback(
        async (id: number) => {
            await deleteCampaign(token, id);
            setCampaigns((prev) => prev.filter((c) => c.id !== id));
        },
        [token]
    );

    return {
        campaigns,
        isLoading,
        reload,
        addCampaign,
        editCampaign,
        removeCampaign,
    };
}
