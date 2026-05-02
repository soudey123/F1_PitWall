from contextlib import asynccontextmanager
import asyncio
import logging
import os

import httpx
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse

from routers import session, leaderboard, pitstops, race_control, standings, predictor, wiki, history, simulation
from routers.simulation import preload_from_disk

logger = logging.getLogger("pitlane")


async def _warm_wiki(client: httpx.AsyncClient) -> None:
    """Pre-populate the wiki teams cache on startup so the first visitor never waits."""
    try:
        from routers.wiki import get_teams

        class _FakeReq:
            class app:
                class state:
                    pass

        _FakeReq.app.state.http_client = client
        await get_teams(_FakeReq())
        logger.info("Wiki teams cache warmed on startup")
    except Exception as e:
        logger.warning("Wiki warm-up failed (non-fatal): %s", e)


@asynccontextmanager
async def lifespan(app: FastAPI):
    app.state.http_client = httpx.AsyncClient(timeout=15.0)

    # 1. Instantly load any GPS races already saved to disk
    n = preload_from_disk()
    if n:
        logger.info("Loaded %d GPS race(s) from disk cache", n)

    # 2. Pre-warm wiki teams in the background (doesn't block startup)
    asyncio.create_task(_warm_wiki(app.state.http_client))

    yield
    await app.state.http_client.aclose()


app = FastAPI(title="PitLane API", version="0.1.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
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


# ── Serve the built React frontend ────────────────────────────────────────────
_DIST = os.path.join(os.path.dirname(__file__), "..", "frontend", "dist")
if os.path.isdir(_DIST):
    app.mount("/assets", StaticFiles(directory=os.path.join(_DIST, "assets")), name="assets")

    @app.get("/{full_path:path}", include_in_schema=False)
    async def spa_fallback(full_path: str, request: Request):
        index = os.path.join(_DIST, "index.html")
        return FileResponse(
            index,
            headers={
                "Cache-Control": "no-store, no-cache, must-revalidate",
                "Pragma": "no-cache",
                "Expires": "0",
            },
        )
