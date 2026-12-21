"""Tests for the Verify endpoint (/api/verify/{short_code})."""

import json
import pytest
from passlib.context import CryptContext
from app.models.analytics import ClickEvent
from tests.conftest import create_test_link

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")


class TestPasswordVerification:
    def test_verify_correct_password(self, client, db, test_user):
        create_test_link(
            db, owner_id=test_user.id, short_code="pwdok",
            original_url="https://secret.example.com",
            password_hash=pwd_context.hash("correct"),
        )
        resp = client.post("/api/verify/pwdok", json={"password": "correct"})
        assert resp.status_code == 200
        assert resp.json()["original_url"] == "https://secret.example.com"

    def test_verify_wrong_password(self, client, db, test_user):
        create_test_link(
            db, owner_id=test_user.id, short_code="pwdbad",
            password_hash=pwd_context.hash("correct"),
        )
        resp = client.post("/api/verify/pwdbad", json={"password": "wrong"})
        assert resp.status_code == 401

    def test_verify_no_password(self, client, db, test_user):
        create_test_link(
            db, owner_id=test_user.id, short_code="pwdmiss",
            password_hash=pwd_context.hash("correct"),
        )
        resp = client.post("/api/verify/pwdmiss", json={})
        assert resp.status_code == 401


class TestLoginVerification:
    def test_verify_login_required_authenticated(self, client, db, test_user):
        create_test_link(
            db, owner_id=test_user.id, short_code="login1",
            original_url="https://members.example.com",
            require_login=True,
        )
        resp = client.post("/api/verify/login1", json={})
        assert resp.status_code == 200
        assert resp.json()["original_url"] == "https://members.example.com"

    def test_verify_login_required_no_auth(self, anon_client, db, test_user):
        create_test_link(
            db, owner_id=test_user.id, short_code="loginno",
            require_login=True,
        )
        resp = anon_client.post("/api/verify/loginno", json={})
        assert resp.status_code == 403


class TestAllowlistVerification:
    def test_verify_allowlist_allowed(self, client, db, test_user):
        create_test_link(
            db, owner_id=test_user.id, short_code="allow1",
            original_url="https://private.example.com",
            require_login=True,
            allowed_emails=json.dumps(["testuser@example.com"]),
        )
        resp = client.post("/api/verify/allow1", json={})
        assert resp.status_code == 200
        assert resp.json()["original_url"] == "https://private.example.com"

    def test_verify_allowlist_denied(self, client, db, test_user):
        create_test_link(
            db, owner_id=test_user.id, short_code="deny1",
            require_login=True,
            allowed_emails=json.dumps(["other@example.com"]),
        )
        resp = client.post("/api/verify/deny1", json={})
        assert resp.status_code == 403


class TestDualProtection:
    def test_verify_dual_password_ok(self, client, db, test_user):
        """Both password and login required — correct password alone should grant access (OR logic)."""
        create_test_link(
            db, owner_id=test_user.id, short_code="dual1",
            original_url="https://dual.example.com",
            password_hash=pwd_context.hash("pass123"),
            require_login=True,
        )
        resp = client.post("/api/verify/dual1", json={"password": "pass123"})
        assert resp.status_code == 200

    def test_verify_dual_login_ok(self, client, db, test_user):
        """Both protections — valid login alone should grant access (OR logic)."""
        create_test_link(
            db, owner_id=test_user.id, short_code="dual2",
            original_url="https://dual.example.com",
            password_hash=pwd_context.hash("pass123"),
            require_login=True,
        )
        # Authenticated user, no password — should pass via login
        resp = client.post("/api/verify/dual2", json={})
        assert resp.status_code == 200


class TestVerifyEdgeCases:
    def test_verify_inactive_link(self, client, db, test_user):
        create_test_link(
            db, owner_id=test_user.id, short_code="inactive_v",
            is_active=False, password_hash=pwd_context.hash("pass"),
        )
        resp = client.post("/api/verify/inactive_v", json={"password": "pass"})
        assert resp.status_code == 400

    def test_verify_not_found(self, client):
        resp = client.post("/api/verify/nosuchcode", json={"password": "x"})
        assert resp.status_code == 404

    def test_verify_expired_link(self, client, db, test_user):
        from datetime import datetime, timedelta
        create_test_link(
            db, owner_id=test_user.id, short_code="expired_v",
            expires_at=datetime.utcnow() - timedelta(days=1),
            password_hash=pwd_context.hash("pass"),
        )
        resp = client.post("/api/verify/expired_v", json={"password": "pass"})
        assert resp.status_code == 400
        assert "expired" in resp.json()["detail"].lower()

    def test_verify_appends_utm_and_captures_analytics(self, client, db, test_user):
        link = create_test_link(
            db,
            owner_id=test_user.id,
            short_code="utm_prot",
            original_url="https://protected.example.com/page?foo=bar",
            password_hash=pwd_context.hash("secret"),
            track_activity=True,
            utm_source="newsletter",
            utm_medium="email",
            utm_campaign="launch",
        )
        resp = client.post(
            "/api/verify/utm_prot",
            json={"password": "secret"},
            headers={
                "referer": "https://www.reddit.com/r/selfhosted",
                "cf-ipcountry": "CA",
                "user-agent": "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1",
            },
        )
        assert resp.status_code == 200
        dest = resp.json()["original_url"]
        assert "foo=bar" in dest
        assert "utm_source=newsletter" in dest
        assert "utm_medium=email" in dest
        assert "utm_campaign=launch" in dest

        db.refresh(link)
        assert link.clicks == 1
        event = db.query(ClickEvent).filter(ClickEvent.link_id == link.id).one()
        assert event.referrer == "reddit.com"
        assert event.country_code == "CA"
        assert event.device_type == "mobile"
        assert event.browser == "Mobile Safari"
        assert event.os == "iOS"

    def test_verify_login_skips_click_event_when_tracking_disabled(self, client, db, test_user):
        link = create_test_link(
            db,
            owner_id=test_user.id,
            short_code="notrack_v",
            original_url="https://quiet.example.com",
            require_login=True,
            track_activity=False,
            utm_source="internal",
        )
        resp = client.post("/api/verify/notrack_v", json={})
        assert resp.status_code == 200
        assert "utm_source=internal" in resp.json()["original_url"]

        db.refresh(link)
        assert link.clicks == 1
        assert db.query(ClickEvent).filter(ClickEvent.link_id == link.id).count() == 0
