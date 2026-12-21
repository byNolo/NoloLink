import { useCallback, useEffect, useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { fetchLinksPaginated, fetchLinkTags } from '../lib/api';
import type { Link, LinkSortBy, TagSummary } from '../lib/api';
import { useDebounce } from './useDebounce';

export interface UseLinksOptions {
    search?: string;
    campaignId?: number | null;
    isActive?: boolean | null;
    tag?: string | null;
    protectedOnly?: boolean;
    hasExpiry?: boolean;
    sortBy?: LinkSortBy;
    page?: number;
    pageSize?: number;
    enabled?: boolean;
}

export function useLinks(options: UseLinksOptions = {}) {
    const {
        search = '',
        campaignId = null,
        isActive = null,
        tag = null,
        protectedOnly = false,
        hasExpiry = false,
        sortBy = 'newest',
        page = 1,
        pageSize = 25,
        enabled = true,
    } = options;

    const { token, isAuthenticated, isLoading: authLoading, currentOrg } = useAuth();
    const debouncedSearch = useDebounce(search, 250);

    const [links, setLinks] = useState<Link[]>([]);
    const [total, setTotal] = useState(0);
    const [tags, setTags] = useState<TagSummary[]>([]);
    const [isInitialLoading, setIsInitialLoading] = useState(true);
    const [isRefreshing, setIsRefreshing] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const hasLoadedForOrgRef = useRef<number | null>(null);
    const requestIdRef = useRef(0);
    const orgId = currentOrg?.org_id ?? null;

    const loadLinks = useCallback(
        async (alsoLoadTags = false) => {
            if (!enabled || authLoading || !isAuthenticated || !orgId) {
                if (!enabled || (!authLoading && !isAuthenticated)) {
                    setIsInitialLoading(false);
                    setIsRefreshing(false);
                }
                return;
            }

            const requestId = ++requestIdRef.current;
            const isFirstLoad = hasLoadedForOrgRef.current !== orgId;

            if (isFirstLoad) {
                setIsInitialLoading(true);
            } else {
                setIsRefreshing(true);
            }
            setError(null);

            try {
                const skip = Math.max(0, (page - 1) * pageSize);
                const linksPromise = fetchLinksPaginated(token, {
                    search: debouncedSearch.trim() || undefined,
                    campaign_id: campaignId ?? undefined,
                    is_active: isActive === null ? undefined : isActive,
                    tag: tag || undefined,
                    protected_only: protectedOnly || undefined,
                    has_expiry: hasExpiry || undefined,
                    sort_by: sortBy,
                    skip,
                    limit: pageSize,
                });

                const tagsPromise = alsoLoadTags || isFirstLoad ? fetchLinkTags(token).catch(() => null) : Promise.resolve(null);
                const [pageResult, tagsResult] = await Promise.all([linksPromise, tagsPromise]);

                if (requestId !== requestIdRef.current) return;

                setLinks(pageResult.items);
                setTotal(pageResult.total);
                if (tagsResult) setTags(tagsResult);
                hasLoadedForOrgRef.current = orgId;
            } catch (err: any) {
                if (requestId !== requestIdRef.current) return;
                setError(err?.message || 'Failed to load links');
            } finally {
                if (requestId === requestIdRef.current) {
                    setIsInitialLoading(false);
                    setIsRefreshing(false);
                }
            }
        },
        [enabled, authLoading, isAuthenticated, orgId, token, debouncedSearch, campaignId, isActive, tag, protectedOnly, hasExpiry, sortBy, page, pageSize]
    );

    useEffect(() => {
        void loadLinks(false);
    }, [loadLinks]);

    const reload = useCallback(() => loadLinks(true), [loadLinks]);

    return {
        links,
        total,
        tags,
        isInitialLoading,
        isRefreshing,
        error,
        reload,
        setLinks,
        debouncedSearch,
    };
}
