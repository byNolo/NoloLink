from urllib.parse import urlparse

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, RedirectResponse
from app.core.config import settings
from app.api.api import api_router
from app.api.endpoints import redirect

app = FastAPI(title=settings.PROJECT_NAME, version=settings.PROJECT_VERSION)


def _get_allowed_origins() -> set[str]:
    allowed = {
        settings.FRONTEND_URL.rstrip("/"),
        settings.SERVER_HOST.rstrip("/"),
    }
    frontend_host = urlparse(settings.FRONTEND_URL).hostname or ""
    if frontend_host in ("localhost", "127.0.0.1"):
        allowed.update({
            "http://localhost:3070",
            "http://localhost:5173",
            "http://127.0.0.1:3070",
            "http://127.0.0.1:5173",
        })
    return allowed


@app.middleware("http")
async def csrf_origin_protection(request: Request, call_next):
    if (
        request.method in ("POST", "PUT", "PATCH", "DELETE")
        and "access_token" in request.cookies
        and not request.headers.get("authorization")
    ):
        origin = request.headers.get("origin")
        if not origin:
            referer = request.headers.get("referer")
            if referer:
                parsed = urlparse(referer)
                if parsed.scheme and parsed.netloc:
                    origin = f"{parsed.scheme}://{parsed.netloc}"

        if not origin or origin.rstrip("/") not in _get_allowed_origins():
            return JSONResponse(
                status_code=403,
                content={"detail": "CSRF validation failed: untrusted origin"},
            )

    return await call_next(request)


# CORS (added after csrf middleware so CORSMiddleware wraps it and adds headers to 403s)
origins = [
    settings.FRONTEND_URL,
    "http://localhost:3070", # Keep localhost for safety
    "http://localhost:5173", # Keep default vite port for safety
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
    expose_headers=["X-Total-Count"],
)

app.include_router(api_router, prefix="/api")
app.include_router(redirect.router)

@app.get("/")
def read_root(request: Request):
    if request.url.hostname == "bnlo.ca":
        return RedirectResponse(url="https://bynolo.ca", status_code=301)
    return {"message": "Welcome to NoloLink API"}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=3071, reload=True)
