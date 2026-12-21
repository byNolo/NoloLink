from urllib.parse import parse_qs, urlparse

from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.api.endpoints import auth
from app.models.user import User


def _mock_oauth_requests(monkeypatch, test_user: User, access_token: str = "oauth-access-token"):
    class TokenResponse:
        def raise_for_status(self):
            return None

        def json(self):
            return {"access_token": access_token}

    class UserResponse:
        def raise_for_status(self):
            return None

        def json(self):
            return {
                "id": test_user.keyn_id,
                "email": test_user.email,
                "username": test_user.username,
                "full_name": test_user.full_name,
            }

    monkeypatch.setattr(auth.requests, "post", lambda *args, **kwargs: TokenResponse())
    monkeypatch.setattr(auth.requests, "get", lambda *args, **kwargs: UserResponse())


def _start_oauth_login(client: TestClient) -> str:
    login_resp = client.get("/api/auth/login", follow_redirects=False)
    assert login_resp.status_code == 307
    state = parse_qs(urlparse(login_resp.headers["location"]).query)["state"][0]
    assert login_resp.cookies.get("oauth_state") == state
    return state


def test_oauth_callback_sets_cross_site_session_cookie(
    admin_client: TestClient,
    db: Session,
    test_user: User,
    monkeypatch,
):
    _mock_oauth_requests(monkeypatch, test_user)
    monkeypatch.setattr(auth.settings, "FRONTEND_URL", "https://nololink.bynolo.ca")

    state = _start_oauth_login(admin_client)
    admin_client.cookies.set("oauth_state", state)

    response = admin_client.get(
        f"/api/auth/callback?code=oauth-code&state={state}",
        follow_redirects=False,
    )

    assert response.status_code == 307
    assert response.headers["location"] == "https://nololink.bynolo.ca"
    set_cookie_headers = response.headers.get_list("set-cookie")
    session_cookie = next(h for h in set_cookie_headers if h.startswith("access_token="))
    assert "access_token=oauth-access-token" in session_cookie
    assert "HttpOnly" in session_cookie
    assert "samesite=none" in session_cookie.lower()
    assert ("Secure" in session_cookie) == auth.settings.FRONTEND_URL.startswith("https://")
    # Verify oauth_state cookie is cleared after callback
    assert any(h.startswith("oauth_state=") and "max-age=0" in h.lower() for h in set_cookie_headers)


def test_oauth_callback_rejects_missing_or_mismatched_state(
    admin_client: TestClient,
    test_user: User,
    monkeypatch,
):
    _mock_oauth_requests(monkeypatch, test_user)
    monkeypatch.setattr(auth.settings, "FRONTEND_URL", "https://nololink.bynolo.ca")

    # Missing oauth_state cookie
    resp_missing = admin_client.get(
        "/api/auth/callback?code=oauth-code&state=random-state",
        follow_redirects=False,
    )
    assert resp_missing.status_code == 400
    assert "state" in resp_missing.json()["detail"].lower()

    # Mismatched state value
    state = _start_oauth_login(admin_client)
    admin_client.cookies.set("oauth_state", state)
    resp_mismatch = admin_client.get(
        "/api/auth/callback?code=oauth-code&state=wrong-state",
        follow_redirects=False,
    )
    assert resp_mismatch.status_code == 400
    assert "state" in resp_mismatch.json()["detail"].lower()


def test_oauth_callback_preserves_existing_user_approval_status(
    admin_client: TestClient,
    db: Session,
    test_user: User,
    monkeypatch,
):
    assert test_user.is_approved is True
    assert test_user.request_status == "approved"

    _mock_oauth_requests(monkeypatch, test_user)
    monkeypatch.setattr(auth.settings, "FRONTEND_URL", "https://nololink.bynolo.ca")

    state = _start_oauth_login(admin_client)
    admin_client.cookies.set("oauth_state", state)
    response = admin_client.get(
        f"/api/auth/callback?code=oauth-code&state={state}",
        follow_redirects=False,
    )
    assert response.status_code == 307

    db.refresh(test_user)
    assert test_user.is_approved is True
    assert test_user.request_status == "approved"


def test_csrf_blocks_cookie_mutation_with_untrusted_origin(
    client: TestClient,
    monkeypatch,
):
    monkeypatch.setattr(auth.settings, "FRONTEND_URL", "https://nololink.bynolo.ca")
    client.cookies.set("access_token", "cookie-session-token")

    resp = client.post(
        "/api/auth/logout",
        headers={"Origin": "https://evil.example"},
    )
    assert resp.status_code == 403
    assert "csrf" in resp.json()["detail"].lower()


def test_csrf_allows_cookie_mutation_with_trusted_origin(
    client: TestClient,
    monkeypatch,
):
    monkeypatch.setattr(auth.settings, "FRONTEND_URL", "https://nololink.bynolo.ca")
    client.cookies.set("access_token", "cookie-session-token")

    resp = client.post(
        "/api/auth/logout",
        headers={"Origin": "https://nololink.bynolo.ca"},
    )
    assert resp.status_code == 200
    assert resp.json()["detail"] == "Logged out"


def test_logout_clears_cookie_with_matching_attributes(
    client: TestClient,
    monkeypatch,
):
    monkeypatch.setattr(auth.settings, "FRONTEND_URL", "https://nololink.bynolo.ca")

    resp = client.post("/api/auth/logout")
    assert resp.status_code == 200
    set_cookie = resp.headers["set-cookie"]
    assert "access_token=" in set_cookie
    assert "Secure" in set_cookie
    assert "samesite=none" in set_cookie.lower()
    assert "max-age=0" in set_cookie.lower()
