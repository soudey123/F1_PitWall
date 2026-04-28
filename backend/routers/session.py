from fastapi import APIRouter, Request

from cache import cache
from config import LIVE_CACHE_TTL
from models import SessionResponse
from services.aggregator import get_session_with_next

router = APIRouter()


@router.get("/session/current", response_model=SessionResponse)
async def current_session(request: Request):
    cache_key = "session:current"
    cached = cache.get(cache_key)
    if cached:
        return cached

    try:
        client = request.app.state.http_client
        result = await get_session_with_next(client)
        cache.set(cache_key, result, LIVE_CACHE_TTL)
        return result
    except Exception:
        stale = cache.get_stale(cache_key)
        if stale:
            stale["is_stale"] = True
            return stale
        return SessionResponse(status="unavailable", is_stale=True)
