"""Tests for the org-wide Saved UTM Presets API (/api/utm-presets/)."""

from app.models.organization import Organization, OrgMembership
from tests.conftest import _make_client
from main import app


class TestUtmPresetsCRUD:
    def test_create_list_update_delete_preset(self, client):
        resp = client.post(
            "/api/utm-presets/",
            json={
                "name": "  Discord Announcement  ",
                "utm_source": "discord",
                "utm_medium": "social",
                "utm_campaign": "launch",
                "utm_term": "  ",
            },
        )
        assert resp.status_code == 200
        created = resp.json()
        assert created["name"] == "Discord Announcement"
        assert created["utm_source"] == "discord"
        assert created["utm_term"] is None
        preset_id = created["id"]

        listed = client.get("/api/utm-presets/")
        assert listed.status_code == 200
        assert len(listed.json()) == 1
        assert listed.json()[0]["id"] == preset_id

        updated = client.put(
            f"/api/utm-presets/{preset_id}",
            json={"name": "Discord Release", "utm_content": "banner"},
        )
        assert updated.status_code == 200
        assert updated.json()["name"] == "Discord Release"
        assert updated.json()["utm_source"] == "discord"
        assert updated.json()["utm_content"] == "banner"

        deleted = client.delete(f"/api/utm-presets/{preset_id}")
        assert deleted.status_code == 200
        assert client.get("/api/utm-presets/").json() == []

    def test_shared_visibility_across_org_members(self, db, test_user, other_user, test_org):
        c1 = _make_client(db, test_user, test_org)
        create_resp = c1.post(
            "/api/utm-presets/",
            json={"name": "Newsletter", "utm_source": "newsletter", "utm_medium": "email"},
        )
        assert create_resp.status_code == 200

        c2 = _make_client(db, other_user, test_org)
        list_resp = c2.get("/api/utm-presets/")
        assert list_resp.status_code == 200
        assert [p["name"] for p in list_resp.json()] == ["Newsletter"]
        app.dependency_overrides.clear()

    def test_org_isolation(self, db, test_user, test_org):
        other_org = Organization(name="Other Org", slug="other-org-utm", plan="free", is_active=True)
        db.add(other_org)
        db.commit()
        db.refresh(other_org)
        db.add(OrgMembership(user_id=test_user.id, org_id=other_org.id, role="owner"))
        db.commit()

        c1 = _make_client(db, test_user, test_org)
        preset = c1.post(
            "/api/utm-presets/",
            json={"name": "OrgA Preset", "utm_source": "orga"},
        ).json()

        c2 = _make_client(db, test_user, other_org)
        assert c2.get("/api/utm-presets/").json() == []
        assert c2.put(f"/api/utm-presets/{preset['id']}", json={"name": "Hack"}).status_code == 404
        assert c2.delete(f"/api/utm-presets/{preset['id']}").status_code == 404
        app.dependency_overrides.clear()

    def test_member_policies_enforced(self, db, test_user, test_superuser, test_org):
        test_org.allow_member_edit = False
        test_org.allow_member_delete = False
        db.commit()

        c_member = _make_client(db, test_user, test_org)
        preset = c_member.post(
            "/api/utm-presets/",
            json={"name": "Member Preset", "utm_source": "member"},
        ).json()

        assert c_member.put(f"/api/utm-presets/{preset['id']}", json={"name": "Denied"}).status_code == 403
        assert c_member.delete(f"/api/utm-presets/{preset['id']}").status_code == 403

        c_admin = _make_client(db, test_superuser, test_org)
        assert c_admin.put(f"/api/utm-presets/{preset['id']}", json={"name": "Admin Edited"}).status_code == 200
        assert c_admin.delete(f"/api/utm-presets/{preset['id']}").status_code == 200
        app.dependency_overrides.clear()

    def test_validation_rejects_empty_name_or_no_utm(self, client):
        r1 = client.post("/api/utm-presets/", json={"name": "   ", "utm_source": "x"})
        assert r1.status_code == 422

        r2 = client.post("/api/utm-presets/", json={"name": "Empty UTMs", "utm_source": "  "})
        assert r2.status_code == 422
