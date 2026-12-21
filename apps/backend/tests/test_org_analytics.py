"""Tests for Org-Wide & Campaign-Level Analytics endpoints (/api/analytics/)."""

from datetime import datetime, timedelta, timezone

from app.models.analytics import ClickEvent
from app.models.organization import Organization
from main import app
from tests.conftest import _make_client, create_test_campaign, create_test_link


class TestAnalyticsOverview:
    def test_org_overview_time_ranges_and_exclude_crawlers(self, admin_client, db, test_superuser):
        now = datetime.now(timezone.utc).replace(tzinfo=None)
        camp = create_test_campaign(db, owner_id=test_superuser.id, name="Launch", color="#38bdf8")

        link1 = create_test_link(
            db,
            owner_id=test_superuser.id,
            short_code="ov1",
            title="Primary",
            campaign_id=camp.id,
            expires_at=now + timedelta(days=3),
        )
        link1.clicks = 5
        link2 = create_test_link(
            db,
            owner_id=test_superuser.id,
            short_code="ov2",
            is_active=False,
        )
        link2.clicks = 2

        db.add_all([
            ClickEvent(
                link_id=link1.id,
                country_code="US",
                referrer="google.com",
                device_type="desktop",
                browser="Chrome",
                os="Linux",
                timestamp=now - timedelta(hours=2),
            ),
            ClickEvent(
                link_id=link1.id,
                country_code="US",
                referrer="discord.com",
                device_type="crawler",
                browser="Discordbot",
                os="Other",
                user_agent="Discordbot/2.0",
                timestamp=now - timedelta(hours=1),
            ),
            ClickEvent(
                link_id=link1.id,
                country_code="CA",
                referrer="reddit.com",
                device_type="mobile",
                browser="Safari",
                os="iOS",
                timestamp=now - timedelta(days=10),
            ),
            ClickEvent(
                link_id=link2.id,
                country_code="GB",
                referrer=None,
                device_type="desktop",
                browser="Firefox",
                os="Windows",
                timestamp=now - timedelta(days=120),
            ),
        ])
        db.commit()

        # 24h includes hourly buckets
        r_24h = admin_client.get("/api/analytics/overview", params={"time_range": "24h"})
        assert r_24h.status_code == 200
        d_24h = r_24h.json()
        assert d_24h["scope"] == "org"
        assert d_24h["summary"]["total_links"] == 2
        assert d_24h["summary"]["active_links"] == 1
        assert d_24h["summary"]["expiring_soon_links"] == 1
        assert d_24h["summary"]["total_clicks"] == 7
        assert d_24h["summary"]["period_clicks"] == 2
        assert d_24h["summary"]["human_clicks"] == 1
        assert d_24h["summary"]["crawler_previews"] == 1
        assert d_24h["summary"]["campaign_count"] == 1
        assert all(":00" in pt["date"] for pt in d_24h["clicks_over_time"])

        # 24h excluding crawlers
        r_24h_h = admin_client.get(
            "/api/analytics/overview",
            params={"time_range": "24h", "exclude_crawlers": True},
        )
        d_24h_h = r_24h_h.json()
        assert d_24h_h["summary"]["period_clicks"] == 1
        assert d_24h_h["summary"]["crawler_previews"] == 1
        assert {d["device"] for d in d_24h_h["device_breakdown"]} == {"desktop"}
        assert d_24h_h["top_links"][0]["short_code"] == "ov1"
        assert d_24h_h["top_links"][0]["period_clicks"] == 1

        # 30d includes CA click
        r_30d = admin_client.get("/api/analytics/overview", params={"time_range": "30d"})
        assert r_30d.json()["summary"]["period_clicks"] == 3

        # all includes 120d-old GB click
        r_all = admin_client.get("/api/analytics/overview", params={"time_range": "all"})
        assert r_all.json()["summary"]["period_clicks"] == 4

    def test_campaign_scope_and_cross_org_404(self, admin_client, db, test_superuser):
        c1 = create_test_campaign(db, owner_id=test_superuser.id, name="ScopeA")
        l1 = create_test_link(db, owner_id=test_superuser.id, short_code="sca1", campaign_id=c1.id)
        create_test_link(db, owner_id=test_superuser.id, short_code="scother")
        db.add(ClickEvent(link_id=l1.id, country_code="US", device_type="desktop"))
        db.commit()

        resp = admin_client.get("/api/analytics/overview", params={"campaign_id": c1.id})
        assert resp.status_code == 200
        data = resp.json()
        assert data["scope"] == "campaign"
        assert data["campaign"]["id"] == c1.id
        assert data["summary"]["total_links"] == 1
        assert data["summary"]["period_clicks"] == 1

        other_org = Organization(name="Other", slug="other-an-org", plan="free", is_active=True)
        db.add(other_org)
        db.commit()
        db.refresh(other_org)
        other_camp = create_test_campaign(db, owner_id=test_superuser.id, name="Foreign", org_id=other_org.id)
        assert admin_client.get("/api/analytics/overview", params={"campaign_id": other_camp.id}).status_code == 404

    def test_privacy_isolation_between_member_and_admin(self, db, test_user, other_user, test_superuser, test_org):
        l_mine = create_test_link(db, owner_id=test_user.id, short_code="pmine")
        l_other = create_test_link(db, owner_id=other_user.id, short_code="pother")
        db.add_all([
            ClickEvent(link_id=l_mine.id, country_code="US", device_type="desktop"),
            ClickEvent(link_id=l_other.id, country_code="DE", device_type="mobile"),
        ])
        db.commit()

        c_member = _make_client(db, test_user, test_org)
        m_data = c_member.get("/api/analytics/overview").json()
        assert m_data["summary"]["total_links"] == 1
        assert m_data["summary"]["period_clicks"] == 1
        assert [c["country"] for c in m_data["top_countries"]] == ["US"]

        c_admin = _make_client(db, test_superuser, test_org)
        a_data = c_admin.get("/api/analytics/overview").json()
        assert a_data["summary"]["total_links"] == 2
        assert a_data["summary"]["period_clicks"] == 2
        app.dependency_overrides.clear()


class TestCampaignAnalytics:
    def test_campaign_analytics_rollups(self, admin_client, db, test_superuser):
        now = datetime.now(timezone.utc).replace(tzinfo=None)
        c_top = create_test_campaign(db, owner_id=test_superuser.id, name="TopCamp", color="#2563eb")
        c_empty = create_test_campaign(db, owner_id=test_superuser.id, name="EmptyCamp")

        l1 = create_test_link(db, owner_id=test_superuser.id, short_code="ca1", campaign_id=c_top.id)
        l1.clicks = 4
        l2 = create_test_link(db, owner_id=test_superuser.id, short_code="ca2", campaign_id=c_top.id, is_active=False)
        l2.clicks = 1

        db.add_all([
            ClickEvent(link_id=l1.id, device_type="desktop", timestamp=now - timedelta(hours=3)),
            ClickEvent(link_id=l1.id, device_type="crawler", user_agent="Slackbot", timestamp=now - timedelta(hours=1)),
        ])
        db.commit()

        resp = admin_client.get("/api/analytics/campaigns", params={"time_range": "7d"})
        assert resp.status_code == 200
        items = resp.json()
        assert [i["id"] for i in items] == [c_top.id, c_empty.id]
        assert items[0]["link_count"] == 2
        assert items[0]["active_link_count"] == 1
        assert items[0]["total_clicks"] == 5
        assert items[0]["period_clicks"] == 2
        assert items[0]["human_clicks"] == 1
        assert items[0]["crawler_previews"] == 1
        assert items[1]["link_count"] == 0

        resp_h = admin_client.get(
            "/api/analytics/campaigns",
            params={"time_range": "7d", "exclude_crawlers": True},
        )
        assert resp_h.json()[0]["period_clicks"] == 1
