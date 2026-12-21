"""Tests for the Links API endpoints (/api/links/)."""

import pytest
from tests.conftest import create_test_link, create_test_campaign
from app.models.analytics import ClickEvent


class TestCreateLink:
    def test_create_link(self, client):
        resp = client.post("/api/links/", json={
            "original_url": "https://example.com/page",
        })
        assert resp.status_code == 200
        data = resp.json()
        assert data["original_url"] == "https://example.com/page"
        assert data["short_code"]  # auto-generated
        assert data["is_active"] is True
        assert data["clicks"] == 0

    def test_create_link_custom_code(self, client):
        resp = client.post("/api/links/", json={
            "original_url": "https://example.com/custom",
            "short_code": "mycode",
        })
        assert resp.status_code == 200
        assert resp.json()["short_code"] == "mycode"

    def test_create_link_duplicate_code(self, client, db, test_user):
        create_test_link(db, owner_id=test_user.id, short_code="dupe")
        resp = client.post("/api/links/", json={
            "original_url": "https://example.com",
            "short_code": "dupe",
        })
        assert resp.status_code == 400

    def test_create_link_with_password(self, client):
        resp = client.post("/api/links/", json={
            "original_url": "https://example.com/secret",
            "password": "supersecret",
        })
        assert resp.status_code == 200
        data = resp.json()
        # Password hash should not leak in response
        assert "password" not in data or data.get("password") is None
        assert "password_hash" not in data
        assert data["has_password"] is True

        resp_open = client.post("/api/links/", json={
            "original_url": "https://example.com/open",
        })
        assert resp_open.status_code == 200
        assert resp_open.json()["has_password"] is False

    def test_create_link_with_expiry(self, client):
        resp = client.post("/api/links/", json={
            "original_url": "https://example.com/temp",
            "expires_at": "2099-12-31T23:59:59",
        })
        assert resp.status_code == 200
        assert resp.json()["expires_at"] is not None

    def test_create_link_short_code_no_plus(self, client):
        resp = client.post("/api/links/", json={
            "original_url": "https://example.com",
            "short_code": "bad+",
        })
        assert resp.status_code == 422  # Validation error

    @pytest.mark.parametrize("bad_url", [
        "javascript:alert(1)",
        "data:text/html,<script>alert(1)</script>",
        "ftp://example.com/file",
    ])
    def test_create_link_rejects_unsafe_url_schemes(self, client, bad_url):
        resp = client.post("/api/links/", json={
            "original_url": bad_url,
        })
        assert resp.status_code == 422

    def test_create_link_rejects_cross_org_campaign(self, client, db, test_user):
        from app.models.organization import Organization
        other_org = Organization(name="Other Org", slug="other-org", plan="free", is_active=True)
        db.add(other_org)
        db.commit()
        db.refresh(other_org)
        other_camp = create_test_campaign(db, owner_id=test_user.id, name="Other Camp", org_id=other_org.id)

        resp = client.post("/api/links/", json={
            "original_url": "https://example.com/cross-org",
            "campaign_id": other_camp.id,
        })
        assert resp.status_code == 404

    def test_create_link_with_all_fields(self, client, db, test_user):
        camp = create_test_campaign(db, owner_id=test_user.id, name="Full Test")
        resp = client.post("/api/links/", json={
            "original_url": "https://example.com/full",
            "short_code": "fulltest",
            "title": "Full Test Link",
            "tags": "test,full",
            "redirect_type": 301,
            "campaign_id": camp.id,
            "is_active": True,
            "require_login": True,
            "allowed_emails": "a@b.com",
            "expires_at": "2099-01-01T00:00:00",
        })
        assert resp.status_code == 200
        data = resp.json()
        assert data["title"] == "Full Test Link"
        assert data["tags"] == "test,full"
        assert data["redirect_type"] == 301
        assert data["campaign_id"] == camp.id


class TestReadLinks:
    def test_read_links(self, client, db, test_user):
        create_test_link(db, owner_id=test_user.id, short_code="read1")
        create_test_link(db, owner_id=test_user.id, short_code="read2")
        resp = client.get("/api/links/")
        assert resp.status_code == 200
        data = resp.json()
        assert len(data) >= 2

    def test_read_links_search(self, client, db, test_user):
        create_test_link(db, owner_id=test_user.id, short_code="searchme",
                         title="Searchable Link", original_url="https://search.example.com")
        resp = client.get("/api/links/", params={"search": "Searchable"})
        assert resp.status_code == 200
        codes = [l["short_code"] for l in resp.json()]
        assert "searchme" in codes

    def test_read_links_filter_campaign(self, client, db, test_user):
        camp = create_test_campaign(db, owner_id=test_user.id, name="FilterCamp")
        create_test_link(db, owner_id=test_user.id, short_code="incamp",
                         campaign_id=camp.id)
        create_test_link(db, owner_id=test_user.id, short_code="nocamp")
        resp = client.get("/api/links/", params={"campaign_id": camp.id})
        assert resp.status_code == 200
        codes = [l["short_code"] for l in resp.json()]
        assert "incamp" in codes
        assert "nocamp" not in codes

    def test_read_links_filter_active(self, client, db, test_user):
        create_test_link(db, owner_id=test_user.id, short_code="active1", is_active=True)
        create_test_link(db, owner_id=test_user.id, short_code="inactive1", is_active=False)
        resp = client.get("/api/links/", params={"is_active": True})
        assert resp.status_code == 200
        codes = [l["short_code"] for l in resp.json()]
        assert "active1" in codes
        assert "inactive1" not in codes


class TestUpdateLink:
    def test_update_link(self, client, db, test_user):
        link = create_test_link(db, owner_id=test_user.id, short_code="upd1",
                                original_url="https://old.com")
        resp = client.put(f"/api/links/{link.id}", json={
            "original_url": "https://new.com",
            "short_code": "upd1",
        })
        assert resp.status_code == 200
        assert resp.json()["original_url"] == "https://new.com"

    def test_update_link_short_code_collision(self, client, db, test_user):
        create_test_link(db, owner_id=test_user.id, short_code="taken")
        link = create_test_link(db, owner_id=test_user.id, short_code="change",
                                original_url="https://example.com")
        resp = client.put(f"/api/links/{link.id}", json={
            "original_url": "https://example.com",
            "short_code": "taken",
        })
        assert resp.status_code == 400

    def test_update_link_toggle_active(self, client, db, test_user):
        link = create_test_link(db, owner_id=test_user.id, short_code="toggle1",
                                is_active=True)
        resp = client.put(f"/api/links/{link.id}", json={
            "original_url": link.original_url,
            "is_active": False,
        })
        assert resp.status_code == 200
        assert resp.json()["is_active"] is False

    def test_update_link_campaign_id_persists_and_clears(self, client, db, test_user):
        camp = create_test_campaign(db, owner_id=test_user.id, name="Launch")
        link = create_test_link(db, owner_id=test_user.id, short_code="campupd")

        # Assign campaign
        resp = client.put(f"/api/links/{link.id}", json={
            "original_url": link.original_url,
            "campaign_id": camp.id,
        })
        assert resp.status_code == 200
        assert resp.json()["campaign_id"] == camp.id

        # Omitting campaign_id preserves existing campaign
        resp_keep = client.put(f"/api/links/{link.id}", json={
            "original_url": "https://updated.example.com",
        })
        assert resp_keep.status_code == 200
        assert resp_keep.json()["campaign_id"] == camp.id

        # Clear campaign with null
        resp_clear = client.put(f"/api/links/{link.id}", json={
            "original_url": "https://updated.example.com",
            "campaign_id": None,
        })
        assert resp_clear.status_code == 200
        assert resp_clear.json()["campaign_id"] is None

        # Assign again and clear with -1
        resp_assign2 = client.put(f"/api/links/{link.id}", json={
            "original_url": "https://updated.example.com",
            "campaign_id": camp.id,
        })
        assert resp_assign2.json()["campaign_id"] == camp.id
        resp_clear2 = client.put(f"/api/links/{link.id}", json={
            "original_url": "https://updated.example.com",
            "campaign_id": -1,
        })
        assert resp_clear2.status_code == 200
        assert resp_clear2.json()["campaign_id"] is None

    @pytest.mark.parametrize("bad_url", [
        "javascript:alert(1)",
        "data:text/html,<script>alert(1)</script>",
        "ftp://example.com/file",
    ])
    def test_update_link_rejects_unsafe_url_schemes(self, client, db, test_user, bad_url):
        link = create_test_link(db, owner_id=test_user.id, short_code=f"safe_{abs(hash(bad_url)) % 10000}")
        resp = client.put(f"/api/links/{link.id}", json={
            "original_url": bad_url,
        })
        assert resp.status_code == 422


class TestDeleteLink:
    def test_delete_link(self, client, db, test_user):
        link = create_test_link(db, owner_id=test_user.id, short_code="del1")
        resp = client.delete(f"/api/links/{link.id}")
        assert resp.status_code == 200
        # Soft delete — link should not appear in listing
        resp2 = client.get("/api/links/")
        codes = [l["short_code"] for l in resp2.json()]
        assert "del1" not in codes

    def test_delete_link_not_found(self, client):
        resp = client.delete("/api/links/99999")
        assert resp.status_code == 404


class TestBulkOperations:
    def test_create_links_bulk(self, client):
        resp = client.post("/api/links/bulk", json=[
            {"original_url": "https://bulk1.com"},
            {"original_url": "https://bulk2.com"},
            {"original_url": "https://bulk3.com"},
        ])
        assert resp.status_code == 200
        data = resp.json()
        assert len(data) == 3

    def test_update_links_bulk(self, client, db, test_user):
        l1 = create_test_link(db, owner_id=test_user.id, short_code="bulk_u1")
        l2 = create_test_link(db, owner_id=test_user.id, short_code="bulk_u2")
        resp = client.put("/api/links/bulk", json={
            "link_ids": [l1.id, l2.id],
            "is_active": False,
            "tags": "bulk-tagged",
        })
        assert resp.status_code == 200
        data = resp.json()
        for link_data in data:
            assert link_data["is_active"] is False
            assert link_data["tags"] == "bulk-tagged"


class TestLinkStats:
    def test_link_stats(self, client, db, test_user):
        create_test_link(db, owner_id=test_user.id, short_code="stats1")
        resp = client.get("/api/links/stats1/stats")
        assert resp.status_code == 200
        data = resp.json()
        assert "clicks" in data
        assert "clicks_over_time" in data

    def test_link_stats_reconciles_tracked_events_and_crawlers(self, client, db, test_user):
        link = create_test_link(db, owner_id=test_user.id, short_code="stats2")
        db.add_all([
            ClickEvent(
                link_id=link.id,
                country_code="US",
                user_agent="Mozilla/5.0 (compatible; Discordbot/2.0; +https://discordapp.com)",
                device_type="desktop",
                browser="Discordbot",
                os="Other",
            ),
            ClickEvent(
                link_id=link.id,
                country_code="CA",
                user_agent="Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1",
                device_type="mobile",
                browser="Mobile Safari",
                os="iOS",
            ),
        ])
        db.commit()

        resp = client.get("/api/links/stats2/stats")
        assert resp.status_code == 200
        data = resp.json()

        assert data["clicks"] == 2
        assert {"device": "crawler", "count": 1} in data["device_breakdown"]
        assert {"device": "mobile", "count": 1} in data["device_breakdown"]
        assert {"type": "Crawler previews", "count": 1} in data["visitor_type_breakdown"]
        assert {"type": "Human clicks", "count": 1} in data["visitor_type_breakdown"]
        assert {"browser": "Discordbot", "count": 1} in data["browser_breakdown"]
        assert {"os": "iOS", "count": 1} in data["os_breakdown"]


class TestOwnershipIsolation:
    def test_link_ownership_isolation(self, db, test_user, other_user, test_org):
        create_test_link(db, owner_id=test_user.id, short_code="mine")
        create_test_link(db, owner_id=other_user.id, short_code="theirs")

        from tests.conftest import _make_client
        from main import app

        # Check as test_user
        c1 = _make_client(db, test_user, test_org)
        resp1 = c1.get("/api/links/")
        codes1 = [l["short_code"] for l in resp1.json()]
        assert "mine" in codes1
        assert "theirs" not in codes1

        # Check as other_user
        c2 = _make_client(db, other_user, test_org)
        resp2 = c2.get("/api/links/")
        codes2 = [l["short_code"] for l in resp2.json()]
        assert "theirs" in codes2
        assert "mine" not in codes2

        app.dependency_overrides.clear()


class TestLinkSortingPaginationAndTags:
    def test_pagination_x_total_count(self, client, db, test_user):
        for i in range(5):
            create_test_link(db, owner_id=test_user.id, short_code=f"page_{i}")

        resp = client.get("/api/links/", params={"skip": 0, "limit": 2})
        assert resp.status_code == 200
        assert len(resp.json()) == 2
        assert int(resp.headers["X-Total-Count"]) == 5

        resp2 = client.get("/api/links/", params={"skip": 4, "limit": 2})
        assert resp2.status_code == 200
        assert len(resp2.json()) == 1
        assert int(resp2.headers["X-Total-Count"]) == 5

    def test_sort_by_variants(self, client, db, test_user):
        from datetime import datetime, timedelta, timezone

        now = datetime.now(timezone.utc).replace(tzinfo=None)
        l_old = create_test_link(db, owner_id=test_user.id, short_code="s_old")
        l_old.created_at = now - timedelta(days=5)
        l_old.clicks = 50
        l_old.expires_at = now + timedelta(days=2)

        l_mid = create_test_link(db, owner_id=test_user.id, short_code="s_mid")
        l_mid.created_at = now - timedelta(days=2)
        l_mid.clicks = 5
        l_mid.expires_at = now + timedelta(days=10)

        l_new = create_test_link(db, owner_id=test_user.id, short_code="s_new")
        l_new.created_at = now
        l_new.clicks = 15
        l_new.expires_at = None
        db.commit()

        assert [l["short_code"] for l in client.get("/api/links/", params={"sort_by": "newest"}).json()] == ["s_new", "s_mid", "s_old"]
        assert [l["short_code"] for l in client.get("/api/links/", params={"sort_by": "oldest"}).json()] == ["s_old", "s_mid", "s_new"]
        assert [l["short_code"] for l in client.get("/api/links/", params={"sort_by": "most_clicked"}).json()] == ["s_old", "s_new", "s_mid"]
        assert [l["short_code"] for l in client.get("/api/links/", params={"sort_by": "least_clicked"}).json()] == ["s_mid", "s_new", "s_old"]
        assert [l["short_code"] for l in client.get("/api/links/", params={"sort_by": "expiring_soon"}).json()] == ["s_old", "s_mid", "s_new"]

    def test_tag_filter_exact_token_and_case_insensitive(self, client, db, test_user):
        create_test_link(db, owner_id=test_user.id, short_code="t_exact", tags="go, news")
        create_test_link(db, owner_id=test_user.id, short_code="t_upper", tags="GO, Tech")
        create_test_link(db, owner_id=test_user.id, short_code="t_partial", tags="google, blog")

        resp = client.get("/api/links/", params={"tag": "go"})
        assert resp.status_code == 200
        codes = {l["short_code"] for l in resp.json()}
        assert codes == {"t_exact", "t_upper"}
        assert int(resp.headers["X-Total-Count"]) == 2

    def test_protected_only_and_has_expiry_filters(self, client, db, test_user):
        from datetime import datetime, timedelta, timezone
        from passlib.context import CryptContext

        pwd_ctx = CryptContext(schemes=["bcrypt"], deprecated="auto")
        now = datetime.now(timezone.utc).replace(tzinfo=None)

        create_test_link(db, owner_id=test_user.id, short_code="f_plain")
        create_test_link(db, owner_id=test_user.id, short_code="f_pwd", password_hash=pwd_ctx.hash("pw"))
        create_test_link(db, owner_id=test_user.id, short_code="f_login", require_login=True, expires_at=now + timedelta(days=3))

        prot = [l["short_code"] for l in client.get("/api/links/", params={"protected_only": True}).json()]
        assert set(prot) == {"f_pwd", "f_login"}

        exp = [l["short_code"] for l in client.get("/api/links/", params={"has_expiry": True}).json()]
        assert exp == ["f_login"]

    def test_tags_summary_respects_privacy(self, db, test_user, other_user, test_org):
        from tests.conftest import _make_client
        from main import app

        create_test_link(db, owner_id=test_user.id, short_code="tag1", tags="Marketing, Social")
        create_test_link(db, owner_id=test_user.id, short_code="tag2", tags="marketing, Blog")
        create_test_link(db, owner_id=other_user.id, short_code="tag3", tags="SecretTag")

        c1 = _make_client(db, test_user, test_org)
        resp = c1.get("/api/links/tags")
        assert resp.status_code == 200
        tags = resp.json()
        tag_map = {t["tag"].lower(): t["count"] for t in tags}
        assert tag_map == {"marketing": 2, "social": 1, "blog": 1}
        assert "secrettag" not in tag_map
        app.dependency_overrides.clear()

    def test_link_stats_time_range_and_exclude_crawlers(self, client, db, test_user):
        from datetime import datetime, timedelta, timezone

        now = datetime.now(timezone.utc).replace(tzinfo=None)
        link = create_test_link(db, owner_id=test_user.id, short_code="statfilter")
        db.add_all([
            ClickEvent(
                link_id=link.id,
                country_code="US",
                device_type="desktop",
                browser="Chrome",
                os="Linux",
                timestamp=now - timedelta(hours=2),
            ),
            ClickEvent(
                link_id=link.id,
                country_code="US",
                device_type="crawler",
                browser="Discordbot",
                os="Other",
                user_agent="Discordbot/2.0",
                timestamp=now - timedelta(hours=1),
            ),
            ClickEvent(
                link_id=link.id,
                country_code="DE",
                device_type="mobile",
                browser="Safari",
                os="iOS",
                timestamp=now - timedelta(days=15),
            ),
        ])
        db.commit()

        r_7d = client.get("/api/links/statfilter/stats", params={"time_range": "7d"})
        assert r_7d.status_code == 200
        d_7d = r_7d.json()
        assert d_7d["clicks"] == 3  # all-time total preserved
        assert {c["country"] for c in d_7d["top_countries"]} == {"US"}

        r_7d_humans = client.get(
            "/api/links/statfilter/stats",
            params={"time_range": "7d", "exclude_crawlers": True},
        )
        assert r_7d_humans.status_code == 200
        d_h = r_7d_humans.json()
        assert {d["device"] for d in d_h["device_breakdown"]} == {"desktop"}
        assert {"type": "Crawler previews", "count": 1} in d_h["visitor_type_breakdown"]
        assert {"type": "Human clicks", "count": 1} in d_h["visitor_type_breakdown"]
