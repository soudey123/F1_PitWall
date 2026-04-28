from fastapi import APIRouter, Query, Request

from cache import cache
from config import LIVE_CACHE_TTL
from models import LeaderboardResponse
from services.aggregator import build_leaderboard

router = APIRouter()


@router.get("/leaderboard", response_model=LeaderboardResponse)
async def leaderboard(request: Request, session_key: int = Query(...)):
    cache_key = f"leaderboard:{session_key}"
    cached = cache.get(cache_key)
    if cached:
        return cached

    try:
        client = request.app.state.http_client
        entries = await build_leaderboard(client, session_key)
        result = {"session_key": session_key, "entries": entries, "is_stale": False}
        cache.set(cache_key, result, LIVE_CACHE_TTL)
        return result
    except Exception:
        stale = cache.get_stale(cache_key)
        if stale:
            stale["is_stale"] = True
            return stale
        return LeaderboardResponse(session_key=session_key, entries=[], is_stale=True)
