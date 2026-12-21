import { useCallback, useEffect, useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { fetchAnalyticsOverview, fetchCampaignAnalytics } from '../lib/api';
import type { AnalyticsOverview, AnalyticsTimeRange, CampaignAnalyticsItem } from '../lib/api';

interface OverviewOptions {
    timeRange: AnalyticsTimeRange;
    excludeCrawlers: boolean;
    campaignId?: number | null;
    enabled?: boolean;
}

export function useAnalyticsOverview({
    timeRange,
    excludeCrawlers,
    campaignId = null,
    enabled = true,
}: OverviewOptions) {
    const { token, isAuthenticated, isLoading: authLoading, currentOrg } = useAuth();
    const [data, setData] = useState<AnalyticsOverview | null>(null);
    const [isInitialLoading, setIsInitialLoading] = useState(true);
    const [isRefreshing, setIsRefreshing] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const hasLoadedRef = useRef<string | null>(null);
    const requestIdRef = useRef(0);
    const orgId = currentOrg?.org_id ?? null;

    const load = useCallback(async () => {
        if (!enabled || authLoading || !isAuthenticated || !orgId) {
            if (!enabled || (!authLoading && !isAuthenticated)) {
                setIsInitialLoading(false);
                setIsRefreshing(false);
            }
            return;
        }

        const scopeKey = `${orgId}:${campaignId ?? 'org'}`;
        const requestId = ++requestIdRef.current;
        if (hasLoadedRef.current !== scopeKey) {
            setIsInitialLoading(true);
        } else {
            setIsRefreshing(true);
        }
        setError(null);

        try {
            const result = await fetchAnalyticsOverview(token, {
                time_range: timeRange,
                exclude_crawlers: excludeCrawlers,
                campaign_id: campaignId ?? undefined,
            });
            if (requestId !== requestIdRef.current) return;
            setData(result);
            hasLoadedRef.current = scopeKey;
        } catch (err: any) {
            if (requestId !== requestIdRef.current) return;
            setError(err?.message || 'Failed to load analytics');
        } finally {
            if (requestId === requestIdRef.current) {
                setIsInitialLoading(false);
                setIsRefreshing(false);
            }
        }
    }, [enabled, authLoading, isAuthenticated, orgId, token, timeRange, excludeCrawlers, campaignId]);

    useEffect(() => {
        void load();
    }, [load]);

    return { data, isInitialLoading, isRefreshing, error, reload: load };
}

interface CampaignAnalyticsOptions {
    timeRange: AnalyticsTimeRange;
    excludeCrawlers: boolean;
    enabled?: boolean;
}

export function useCampaignAnalytics({
    timeRange,
    excludeCrawlers,
    enabled = true,
}: CampaignAnalyticsOptions) {
    const { token, isAuthenticated, isLoading: authLoading, currentOrg } = useAuth();
    const [items, setItems] = useState<CampaignAnalyticsItem[]>([]);
    const [isInitialLoading, setIsInitialLoading] = useState(true);
    const [isRefreshing, setIsRefreshing] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const hasLoadedOrgRef = useRef<number | null>(null);
    const requestIdRef = useRef(0);
    const orgId = currentOrg?.org_id ?? null;

    const load = useCallback(async () => {
        if (!enabled || authLoading || !isAuthenticated || !orgId) {
            if (!enabled || (!authLoading && !isAuthenticated)) {
                setIsInitialLoading(false);
                setIsRefreshing(false);
            }
            return;
        }

        const requestId = ++requestIdRef.current;
        if (hasLoadedOrgRef.current !== orgId) {
            setIsInitialLoading(true);
        } else {
            setIsRefreshing(true);
        }
        setError(null);

        try {
            const result = await fetchCampaignAnalytics(token, {
                time_range: timeRange,
                exclude_crawlers: excludeCrawlers,
            });
            if (requestId !== requestIdRef.current) return;
            setItems(result);
            hasLoadedOrgRef.current = orgId;
        } catch (err: any) {
            if (requestId !== requestIdRef.current) return;
            setError(err?.message || 'Failed to load campaign analytics');
        } finally {
            if (requestId === requestIdRef.current) {
                setIsInitialLoading(false);
                setIsRefreshing(false);
            }
        }
    }, [enabled, authLoading, isAuthenticated, orgId, token, timeRange, excludeCrawlers]);

    useEffect(() => {
        void load();
    }, [load]);

    return { items, isInitialLoading, isRefreshing, error, reload: load };
}
