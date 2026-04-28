from fastapi import APIRouter, Query, Request

from cache import cache
from config import LIVE_CACHE_TTL
from models import PitStopsResponse
from services.aggregator import build_pit_stops

router = APIRouter()


@router.get("/pitstops", response_model=PitStopsResponse)
async def pitstops(request: Request, session_key: int = Query(...)):
    cache_key = f"pitstops:{session_key}"
    cached = cache.get(cache_key)
    if cached:
        return cached

    try:
        client = request.app.state.http_client
        stops = await build_pit_stops(client, session_key)
        result = {"session_key": session_key, "stops": stops, "is_stale": False}
        cache.set(cache_key, result, LIVE_CACHE_TTL)
        return result
    except Exception:
        stale = cache.get_stale(cache_key)
        if stale:
            stale["is_stale"] = True
            return stale
        return PitStopsResponse(session_key=session_key, stops=[], is_stale=True)
