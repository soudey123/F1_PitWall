from fastapi import APIRouter, Query, Request

from cache import cache
from config import LIVE_CACHE_TTL
from models import RaceControlResponse
from services import openf1
from services.aggregator import compute_active_flag

router = APIRouter()


@router.get("/race-control", response_model=RaceControlResponse)
async def race_control(request: Request, session_key: int = Query(...)):
    cache_key = f"race_control:{session_key}"
    cached = cache.get(cache_key)
    if cached:
        return cached

    try:
        client = request.app.state.http_client
        messages = await openf1.get_race_control(client, session_key)
        active_flag = compute_active_flag(messages)
        result = {
            "session_key": session_key,
            "active_flag": active_flag,
            "messages": messages,
            "is_stale": False,
        }
        cache.set(cache_key, result, LIVE_CACHE_TTL)
        return result
    except Exception:
        stale = cache.get_stale(cache_key)
        if stale:
            stale["is_stale"] = True
            return stale
        return RaceControlResponse(session_key=session_key, active_flag=None, messages=[], is_stale=True)
