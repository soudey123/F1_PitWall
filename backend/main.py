from contextlib import asynccontextmanager
import os

import httpx
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse, Response

from routers import session, leaderboard, pitstops, race_control, standings, predictor, wiki, history, simulation


@asynccontextmanager
async def lifespan(app: FastAPI):
    app.state.http_client = httpx.AsyncClient(timeout=10.0)
    yield
    await app.state.http_client.aclose()


app = FastAPI(title="PitLane API", version="0.1.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],   # widened for Replit / production deployment
    allow_methods=["GET"],
    allow_headers=["*"],
)

app.include_router(session.router, prefix="/api")
app.include_router(leaderboard.router, prefix="/api")
app.include_router(pitstops.router, prefix="/api")
app.include_router(race_control.router, prefix="/api")
app.include_router(standings.router, prefix="/api")
app.include_router(predictor.router, prefix="/api")
app.include_router(wiki.router, prefix="/api")
app.include_router(history.router, prefix="/api")
app.include_router(simulation.router, prefix="/api")


@app.get("/api/health")
async def health():
    return {"status": "ok"}


# ── Serve the built React frontend (production / Replit) ──────────────────────
# The Vite build outputs to frontend/dist relative to the repo root.
# This block mounts the static assets and adds a SPA fallback so that
# React Router paths (e.g. /wiki, /simulation) return index.html.
_DIST = os.path.join(os.path.dirname(__file__), "..", "frontend", "dist")
if os.path.isdir(_DIST):
    # Serve /assets/* and other static files
    app.mount("/assets", StaticFiles(directory=os.path.join(_DIST, "assets")), name="assets")

    @app.get("/{full_path:path}", include_in_schema=False)
    async def spa_fallback(full_path: str, request: Request):
        """Return index.html for any non-API path so React Router works."""
        index = os.path.join(_DIST, "index.html")
        return FileResponse(
            index,
            headers={
                "Cache-Control": "no-store, no-cache, must-revalidate",
                "Pragma": "no-cache",
                "Expires": "0",
            },
        )
