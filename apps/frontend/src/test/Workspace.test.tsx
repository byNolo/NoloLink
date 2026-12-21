import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider } from '../context/AuthContext';
import { ToastProvider, ConfirmProvider } from '../components/ui';
import Dashboard from '../components/Dashboard';
import AnalyticsPage from '../pages/AnalyticsPage';
import CampaignsPage from '../pages/CampaignsPage';

const mockFetch = vi.fn();
globalThis.fetch = mockFetch;

const TEST_USER = {
    id: 1,
    username: 'alex',
    full_name: 'Alex Doe',
    email: 'alex@example.com',
    is_active: true,
    is_superuser: false,
    is_approved: true,
    request_status: 'approved',
};

const TEST_ORGS = [
    {
        id: 1,
        org_id: 1,
        org_name: 'byNolo',
        org_slug: 'bynolo',
        role: 'owner',
        joined_at: '2026-01-01T00:00:00Z',
    },
];

function setupWorkspaceMocks() {
    mockFetch.mockImplementation(async (url: string) => {
        if (url.includes('/api/users/me')) {
            return { ok: true, json: async () => TEST_USER };
        }
        if (url.includes('/api/orgs/mine')) {
            return { ok: true, json: async () => TEST_ORGS };
        }
        if (url.includes('/api/campaigns/')) {
            return {
                ok: true,
                json: async () => [{ id: 10, name: 'Launch', color: '#38bdf8', owner_id: 1, created_at: '2026-01-01' }],
            };
        }
        if (url.includes('/api/utm-presets/')) {
            return {
                ok: true,
                json: async () => [
                    {
                        id: 5,
                        name: 'Discord Post',
                        org_id: 1,
                        created_by: 1,
                        utm_source: 'discord',
                        utm_medium: 'social',
                        created_at: '2026-01-01',
                    },
                ],
            };
        }
        if (url.includes('/api/links/tags')) {
            return { ok: true, json: async () => [{ tag: 'promo', count: 1 }] };
        }
        if (url.includes('/api/links/')) {
            return {
                ok: true,
                headers: new Headers({ 'X-Total-Count': '1' }),
                json: async () => [
                    {
                        id: 99,
                        short_code: 'launch1',
                        original_url: 'https://example.com/launch',
                        title: 'Launch Post',
                        tags: 'promo',
                        clicks: 14,
                        is_active: true,
                        owner_id: 1,
                        campaign_id: 10,
                        track_activity: true,
                        require_login: true,
                        has_password: true,
                        utm_source: 'discord',
                        redirect_type: 301,
                        created_at: '2026-01-01T00:00:00Z',
                    },
                ],
            };
        }
        if (url.includes('/api/analytics/overview')) {
            return {
                ok: true,
                json: async () => ({
                    time_range: '30d',
                    exclude_crawlers: false,
                    scope: 'org',
                    summary: {
                        total_links: 4,
                        active_links: 3,
                        expiring_soon_links: 1,
                        total_clicks: 120,
                        period_clicks: 45,
                        human_clicks: 40,
                        crawler_previews: 5,
                        campaign_count: 1,
                    },
                    clicks_over_time: [{ date: '2026-12-01', count: 12 }],
                    top_countries: [{ country: 'CA', count: 25 }],
                    top_referrers: [{ referrer: 'discord.com', count: 20 }],
                    device_breakdown: [{ device: 'desktop', count: 30 }],
                    browser_breakdown: [{ browser: 'Chrome', count: 30 }],
                    os_breakdown: [{ os: 'Linux', count: 30 }],
                    visitor_type_breakdown: [],
                    top_links: [
                        {
                            id: 99,
                            short_code: 'launch1',
                            title: 'Launch Post',
                            original_url: 'https://example.com/launch',
                            clicks: 14,
                            period_clicks: 10,
                        },
                    ],
                }),
            };
        }
        if (url.includes('/api/analytics/campaigns')) {
            return {
                ok: true,
                json: async () => [
                    {
                        id: 10,
                        name: 'Launch',
                        color: '#38bdf8',
                        owner_id: 1,
                        created_at: '2026-01-01T00:00:00Z',
                        link_count: 3,
                        active_link_count: 2,
                        total_clicks: 50,
                        period_clicks: 22,
                        human_clicks: 20,
                        crawler_previews: 2,
                    },
                ],
            };
        }
        return { ok: false };
    });
}

function renderWithProviders(ui: React.ReactElement, initialEntries = ['/']) {
    localStorage.setItem('token', 'tok');
    return render(
        <AuthProvider>
            <ToastProvider>
                <ConfirmProvider>
                    <MemoryRouter initialEntries={initialEntries}>{ui}</MemoryRouter>
                </ConfirmProvider>
            </ToastProvider>
        </AuthProvider>
    );
}

describe('Command-First Workspace', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        localStorage.clear();
        setupWorkspaceMocks();
    });

    it('renders Quick Shorten bar, security/metadata badges, pagination, and keeps search mounted', async () => {
        renderWithProviders(<Dashboard />);

        expect(await screen.findByText('Launch Post')).toBeInTheDocument();
        expect(screen.getByPlaceholderText(/Paste a long URL to shorten instantly/i)).toBeInTheDocument();
        expect(screen.getByText('Password')).toBeInTheDocument();
        expect(screen.getByText('KeyN')).toBeInTheDocument();
        expect(screen.getByText('UTM')).toBeInTheDocument();
        expect(screen.getByText('301')).toBeInTheDocument();
        expect(screen.getByText(/Showing/i)).toBeInTheDocument();

        const searchInput = screen.getByLabelText('Search links');
        const user = userEvent.setup();
        await user.type(searchInput, 'launch');
        expect(searchInput).toBeInTheDocument();
        expect(searchInput).toHaveValue('launch');
    });

    it('opens Command Palette with Ctrl+K and filters commands', async () => {
        renderWithProviders(<Dashboard />);
        await screen.findByText('Launch Post');

        const user = userEvent.setup();
        await user.keyboard('{Control>}k{/Control}');
        const paletteInput = await screen.findByPlaceholderText(/Type a command or jump to/i);
        await user.type(paletteInput, 'Analytics');
        expect(screen.getByText('Go to Org Analytics')).toBeInTheDocument();
    });

    it('opens LinkFormDrawer and displays Saved UTM Preset selector', async () => {
        renderWithProviders(<Dashboard />);
        await screen.findByText('Launch Post');

        const user = userEvent.setup();
        await user.click(screen.getByRole('button', { name: 'New Link' }));
        expect(await screen.findByRole('dialog', { name: 'New Link' })).toBeInTheDocument();

        await user.click(screen.getByRole('button', { name: /UTM Parameters/i }));
        expect(await screen.findByText('Discord Post')).toBeInTheDocument();
    });

    it('renders AnalyticsPage KPIs, controls, and top links', async () => {
        renderWithProviders(<AnalyticsPage />, ['/analytics']);

        expect(await screen.findByText('Org Analytics')).toBeInTheDocument();
        await waitFor(() => expect(screen.getByText('45')).toBeInTheDocument());
        expect(screen.getByText('Period Clicks')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: '7d' })).toBeInTheDocument();
        expect(screen.getByText('Top Performing Links')).toBeInTheDocument();
        expect(screen.getByText('/launch1')).toBeInTheDocument();
    });

    it('renders CampaignsPage cards with rollup metrics', async () => {
        renderWithProviders(<CampaignsPage />, ['/campaigns']);

        expect(await screen.findByRole('heading', { name: 'Campaigns' })).toBeInTheDocument();
        expect(await screen.findByText('Launch')).toBeInTheDocument();
        expect(screen.getByText('22')).toBeInTheDocument();
        expect(screen.getByText(/20 human · 2 crawler/)).toBeInTheDocument();
    });
});
