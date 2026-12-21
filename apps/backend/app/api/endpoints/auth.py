from fastapi import APIRouter, Depends, HTTPException, Request, Response
from fastapi.responses import RedirectResponse
from sqlalchemy.orm import Session
import requests
import secrets
from urllib.parse import urlencode

from app.core.config import settings
from app.db.session import get_db
from app.crud import user as crud_user
from app.schemas import user as user_schema

router = APIRouter()

@router.get("/login")
def login(request: Request):
    state = secrets.token_urlsafe(32)
    is_https = settings.FRONTEND_URL.startswith("https://")

    params = {
        "client_id": settings.KEYN_CLIENT_ID,
        "redirect_uri": settings.KEYN_REDIRECT_URI,
        "scope": "id,username,email,full_name",
        "state": state
    }
    auth_url = f"{settings.KEYN_AUTH_URL}/oauth/authorize?{urlencode(params)}"
    # We need to handle the fact that the callback URI must match what KeyN expects.
    # If KeyN expects /auth/callback, but we are now at /api/auth/callback, we need to be careful.
    # Assuming KEYN_REDIRECT_URI in env is correct.
    response = RedirectResponse(auth_url)
    response.set_cookie(
        key="oauth_state",
        value=state,
        httponly=True,
        secure=is_https,
        samesite="lax",
        path="/",
        max_age=600,
    )
    return response

@router.get("/callback")
def callback(request: Request, code: str, state: str, db: Session = Depends(get_db)):
    is_https = settings.FRONTEND_URL.startswith("https://")
    expected_state = request.cookies.get("oauth_state")
    if not expected_state or not secrets.compare_digest(expected_state, state):
        raise HTTPException(status_code=400, detail="Invalid OAuth state")

    # 1. Exchange code for token
    token_url = f"{settings.KEYN_AUTH_URL}/oauth/token"
    token_data = {
        "grant_type": "authorization_code",
        "code": code,
        "client_id": settings.KEYN_CLIENT_ID,
        "client_secret": settings.KEYN_CLIENT_SECRET,
        "redirect_uri": settings.KEYN_REDIRECT_URI,
    }
    
    try:
        token_res = requests.post(token_url, data=token_data, timeout=10)
        token_res.raise_for_status()
        token_json = token_res.json()
        access_token = token_json["access_token"]
    except Exception:
        raise HTTPException(status_code=400, detail="Failed to exchange token")

    # 2. Get user info
    user_info_url = f"{settings.KEYN_AUTH_URL}/api/user-scoped"
    headers = {"Authorization": f"Bearer {access_token}"}
    
    try:
        user_res = requests.get(user_info_url, headers=headers, timeout=10)
        user_res.raise_for_status()
        user_data = user_res.json()
    except Exception:
        raise HTTPException(status_code=400, detail="Failed to fetch user info")

    # 3. Create or Update User in DB
    existing_user = crud_user.get_user_by_keyn_id(db, keyn_id=str(user_data["id"]))

    if existing_user:
        # Update profile details only; preserve is_approved and request_status
        user_update = user_schema.UserUpdate(
            email=user_data["email"],
            username=user_data["username"],
            full_name=user_data.get("full_name"),
            avatar_url=user_data.get("avatar_url"),
        )
        crud_user.update_user(db, existing_user, user_update)
    else:
        user_in = user_schema.UserCreate(
            keyn_id=str(user_data["id"]),
            email=user_data["email"],
            username=user_data["username"],
            full_name=user_data.get("full_name"),
            avatar_url=user_data.get("avatar_url"),
        )
        crud_user.create_user(db, user_in)

    response = RedirectResponse(settings.FRONTEND_URL)
    response.set_cookie(
        key="access_token",
        value=access_token,
        httponly=True,
        secure=is_https,
        samesite="none" if is_https else "lax",
        path="/",
        max_age=60 * 60 * 24 * 7,
    )
    response.delete_cookie(
        "oauth_state",
        path="/",
        secure=is_https,
        samesite="lax",
        httponly=True,
    )
    return response


@router.post("/logout")
def logout(response: Response):
    is_https = settings.FRONTEND_URL.startswith("https://")
    response.delete_cookie(
        "access_token",
        path="/",
        secure=is_https,
        samesite="none" if is_https else "lax",
        httponly=True,
    )
    return {"detail": "Logged out"}
