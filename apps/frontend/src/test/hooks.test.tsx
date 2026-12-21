import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, renderHook, act, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { useDebounce } from '../hooks/useDebounce';
import { useLinks } from '../hooks/useLinks';
import { AuthProvider } from '../context/AuthContext';
import { ToastProvider, useToast, ConfirmProvider, useConfirm } from '../components/ui';

const mockFetch = vi.fn();
globalThis.fetch = mockFetch;

describe('useDebounce', () => {
    beforeEach(() => {
        vi.useFakeTimers();
    });

    afterEach(() => {
        vi.useRealTimers();
    });

    it('delays value updates until delay expires', () => {
        const { result, rerender } = renderHook(({ val }) => useDebounce(val, 250), {
            initialProps: { val: 'initial' },
        });
        expect(result.current).toBe('initial');

        rerender({ val: 'updated' });
        expect(result.current).toBe('initial');

        act(() => {
            vi.advanceTimersByTime(249);
        });
        expect(result.current).toBe('initial');

        act(() => {
            vi.advanceTimersByTime(1);
        });
        expect(result.current).toBe('updated');
    });
});

describe('useLinks', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        localStorage.clear();
        localStorage.setItem('token', 'tok');
    });

    it('fetches once on mount, reads X-Total-Count, and refreshes without unmounting', async () => {
        mockFetch.mockImplementation(async (url: string) => {
            if (url.includes('/api/users/me')) {
                return {
                    ok: true,
                    json: async () => ({
                        id: 1,
                        username: 'tester',
                        email: 't@example.com',
                        is_active: true,
                        is_superuser: false,
                        is_approved: true,
                        request_status: 'approved',
                    }),
                };
            }
            if (url.includes('/api/orgs/mine')) {
                return {
                    ok: true,
                    json: async () => [
                        { id: 1, org_id: 7, org_name: 'Org 7', org_slug: 'org-7', role: 'owner', joined_at: '2026-01-01' },
                    ],
                };
            }
            if (url.includes('/api/links/tags')) {
                return { ok: true, json: async () => [{ tag: 'dev', count: 2 }] };
            }
            if (url.includes('/api/links/')) {
                return {
                    ok: true,
                    headers: new Headers({ 'X-Total-Count': '12' }),
                    json: async () => [{ id: 1, short_code: 'hello', original_url: 'https://example.com', clicks: 3, is_active: true, owner_id: 1, created_at: '2026-01-01', track_activity: true, require_login: false }],
                };
            }
            return { ok: false };
        });

        const wrapper = ({ children }: { children: ReactNode }) => <AuthProvider>{children}</AuthProvider>;
        const { result, rerender } = renderHook(({ search }) => useLinks({ search }), {
            wrapper,
            initialProps: { search: '' },
        });

        await waitFor(() => {
            expect(result.current.isInitialLoading).toBe(false);
        });
        expect(result.current.total).toBe(12);
        expect(result.current.links).toHaveLength(1);
        expect(result.current.tags).toEqual([{ tag: 'dev', count: 2 }]);

        const linkCallsBefore = mockFetch.mock.calls.filter((c) => String(c[0]).includes('/api/links/?')).length;
        expect(linkCallsBefore).toBe(1);

        // Search update should NOT flip isInitialLoading back to true
        rerender({ search: 'hello' });
        await waitFor(() => {
            const linkCallsAfter = mockFetch.mock.calls.filter((c) => String(c[0]).includes('/api/links/?')).length;
            expect(linkCallsAfter).toBe(2);
        });
        expect(result.current.isInitialLoading).toBe(false);
    });
});

describe('ToastProvider', () => {
    it('shows and dismisses toast messages', async () => {
        function Trigger() {
            const toast = useToast();
            return <button onClick={() => toast.success('Copied link!')}>Show</button>;
        }
        render(
            <ToastProvider>
                <Trigger />
            </ToastProvider>
        );
        const user = userEvent.setup();
        await user.click(screen.getByText('Show'));
        expect(await screen.findByText('Copied link!')).toBeInTheDocument();

        await user.click(screen.getByLabelText('Dismiss notification'));
        expect(screen.queryByText('Copied link!')).not.toBeInTheDocument();
    });
});

describe('ConfirmProvider', () => {
    it('resolves true on confirm and false on cancel', async () => {
        const results: boolean[] = [];
        function Trigger() {
            const confirm = useConfirm();
            return (
                <button
                    onClick={async () => {
                        const ok = await confirm({
                            title: 'Delete link?',
                            description: 'This cannot be undone.',
                            confirmLabel: 'Delete',
                            variant: 'danger',
                        });
                        results.push(ok);
                    }}
                >
                    Ask
                </button>
            );
        }

        render(
            <ConfirmProvider>
                <Trigger />
            </ConfirmProvider>
        );

        const user = userEvent.setup();
        await user.click(screen.getByText('Ask'));
        expect(await screen.findByText('Delete link?')).toBeInTheDocument();
        await user.click(screen.getByRole('button', { name: 'Delete' }));
        await waitFor(() => expect(results).toEqual([true]));

        await user.click(screen.getByText('Ask'));
        expect(await screen.findByText('Delete link?')).toBeInTheDocument();
        await user.click(screen.getByRole('button', { name: 'Cancel' }));
        await waitFor(() => expect(results).toEqual([true, false]));
    });
});
