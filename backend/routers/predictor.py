import asyncio
from datetime import datetime, timezone

from fastapi import APIRouter, Query, Request

from cache import cache
from config import SCHEDULE_CACHE_TTL
from services import jolpica
from services.predictor import build_prediction, build_llm_analysis

router = APIRouter()

# Base weights used to proportionally scale the active factor set
_BASE_WEIGHTS: dict[str, float] = {
    "recent_form": 0.40,
    "championship_pts": 0.30,
    "circuit_history": 0.20,
    "constructor": 0.10,
}

# Non-scoring factors that are handled separately (not normalised into core weights)
_EXTRA_FACTORS = {"experience", "dnf_risk"}


def _parse_factors(factors_str: str) -> dict[str, float]:
    """
    Parse a comma-separated factor string into a weight dict.
    Core factors use their base weights (normalised to 1.0 across active ones).
    experience → adds 0.05 bonus key
    dnf_risk   → adds 0.10 penalty key
    """
    names = [f.strip() for f in factors_str.split(",") if f.strip()]

    core_names = [n for n in names if n not in _EXTRA_FACTORS]
    extras = [n for n in names if n in _EXTRA_FACTORS]

    # Assign base weights to active core factors, normalise
    raw = {n: _BASE_WEIGHTS.get(n, 0.10) for n in core_names}
    total = sum(raw.values()) or 1.0
    result: dict[str, float] = {k: v / total for k, v in raw.items()}

    # Extra factors as flag values
    if "experience" in extras:
        result["experience"] = 0.05
    if "dnf_risk" in extras:
        result["dnf_risk"] = 0.10

    return result


def _find_next_race(races: list[dict]) -> dict | None:
    now = datetime.now(timezone.utc)
    for race in races:
        race_time = race.get("time", "14:00:00Z")
        try:
            dt = datetime.fromisoformat(
                f"{race['date']}T{race_time}".replace("Z", "+00:00")
            )
            if dt > now:
                return race
        except (ValueError, KeyError):
            continue
    return None


@router.get("/predictor/races")
async def upcoming_races(request: Request):
    """Return the list of upcoming races for the current season."""
    cache_key = "predictor:races"
    cached = cache.get(cache_key)
    if cached:
        return cached

    try:
        client = request.app.state.http_client
        races = await jolpica.get_schedule(client, "current")
        now = datetime.now(timezone.utc)

        upcoming = []
        for race in races:
            race_time = race.get("time", "14:00:00Z")
            try:
                dt = datetime.fromisoformat(
                    f"{race['date']}T{race_time}".replace("Z", "+00:00")
                )
                if dt > now:
                    upcoming.append({
                        "round": race.get("round"),
                        "name": race.get("raceName", ""),
                        "circuit_id": race.get("Circuit", {}).get("circuitId", ""),
                        "circuit_name": race.get("Circuit", {}).get("circuitName", ""),
                        "country": race.get("Circuit", {}).get("Location", {}).get("country", ""),
                        "date": race.get("date"),
                    })
            except (ValueError, KeyError):
                continue

        result = {"upcoming": upcoming}
        cache.set(cache_key, result, SCHEDULE_CACHE_TTL)
        return result
    except Exception as e:
        return {"upcoming": [], "error": str(e)}


@router.get("/predictor/predict")
async def predict_race(
    circuit_id: str,
    request: Request,
    mode: str = Query("ml", regex="^(ml|llm|both)$"),
    factors: str = Query("recent_form,championship_pts,circuit_history,constructor"),
):
    """Generate a race prediction for a given circuit."""
    cache_key = f"predictor:{circuit_id}:{mode}:{factors}"
    cached = cache.get(cache_key)
    if cached:
        return cached

    try:
        client = request.app.state.http_client

        schedule, driver_standings, race_results, circuit_history = await asyncio.gather(
            jolpica.get_schedule(client, "current"),
            jolpica.get_driver_standings(client, "current"),
            jolpica.get_race_results(client, "current"),
            jolpica.get_circuit_history(client, circuit_id, limit=10),
        )

        # Find the specific race for this circuit
        target_race = next(
            (r for r in schedule if r.get("Circuit", {}).get("circuitId") == circuit_id),
            _find_next_race(schedule),
        )

        if not target_race:
            return {"error": "Race not found in schedule"}

        factor_weights = _parse_factors(factors)
        ml_result = build_prediction(target_race, driver_standings, race_results, circuit_history, factor_weights)

        if mode == "ml":
            cache.set(cache_key, ml_result, SCHEDULE_CACHE_TTL)
            return ml_result

        if mode == "llm":
            llm_result = await build_llm_analysis(client, circuit_id, ml_result)
            response = {"ml": ml_result, "llm": llm_result, "mode": "llm"}
            cache.set(cache_key, response, SCHEDULE_CACHE_TTL)
            return response

        # mode == "both"
        llm_result = await build_llm_analysis(client, circuit_id, ml_result)
        response = {"ml": ml_result, "llm": llm_result, "mode": "both"}
        cache.set(cache_key, response, SCHEDULE_CACHE_TTL)
        return response

    except Exception as e:
        stale = cache.get_stale(cache_key)
        if stale:
            stale["is_stale"] = True
            return stale
        return {"error": str(e)}
