import asyncio

from fastapi import APIRouter, Query, Request

from cache import cache
from config import SCHEDULE_CACHE_TTL
from services import jolpica

router = APIRouter()


def _build_points_progression(races: list[dict]) -> dict[str, list[dict]]:
    """Build cumulative points per driver across races for sparklines."""
    driver_points: dict[str, list[dict]] = {}

    for race in races:
        round_num = int(race.get("round", 0))
        race_name = race.get("raceName", "")
        for result in race.get("Results", []):
            driver_id = result["Driver"]["driverId"]
            code = result["Driver"].get("code", "")
            pts = float(result.get("points", 0))

            if driver_id not in driver_points:
                driver_points[driver_id] = []

            prev_total = driver_points[driver_id][-1]["cumulative"] if driver_points[driver_id] else 0
            driver_points[driver_id].append({
                "round": round_num,
                "race": race_name,
                "points": pts,
                "cumulative": prev_total + pts,
            })

    return driver_points


def _build_constructor_progression(races: list[dict]) -> dict[str, list[dict]]:
    """Build cumulative points per constructor across races."""
    constructor_points: dict[str, list[dict]] = {}

    for race in races:
        round_num = int(race.get("round", 0))
        race_name = race.get("raceName", "")
        # Aggregate points per constructor per race
        race_totals: dict[str, float] = {}
        for result in race.get("Results", []):
            cid = result["Constructor"]["constructorId"]
            pts = float(result.get("points", 0))
            race_totals[cid] = race_totals.get(cid, 0) + pts

        for cid, pts in race_totals.items():
            if cid not in constructor_points:
                constructor_points[cid] = []
            prev_total = constructor_points[cid][-1]["cumulative"] if constructor_points[cid] else 0
            constructor_points[cid].append({
                "round": round_num,
                "race": race_name,
                "points": pts,
                "cumulative": prev_total + pts,
            })

    return constructor_points


@router.get("/standings/drivers")
async def driver_standings(request: Request, year: str = Query("current")):
    cache_key = f"driver_standings:{year}"
    cached = cache.get(cache_key)
    if cached:
        return cached

    try:
        client = request.app.state.http_client
        standings_raw, races = await asyncio.gather(
            jolpica.get_driver_standings(client, year),
            jolpica.get_race_results(client, year),
        )

        progression = _build_points_progression(races)

        drivers = []
        for entry in standings_raw:
            driver = entry.get("Driver", {})
            constructors = entry.get("Constructors", [])
            driver_id = driver.get("driverId", "")

            drivers.append({
                "position": int(entry.get("position", 0)),
                "driver_id": driver_id,
                "code": driver.get("code", ""),
                "given_name": driver.get("givenName", ""),
                "family_name": driver.get("familyName", ""),
                "nationality": driver.get("nationality", ""),
                "permanent_number": driver.get("permanentNumber"),
                "points": float(entry.get("points", 0)),
                "wins": int(entry.get("wins", 0)),
                "team_name": constructors[0].get("name", "") if constructors else "",
                "team_id": constructors[0].get("constructorId", "") if constructors else "",
                "progression": progression.get(driver_id, []),
            })

        rounds_completed = [{"round": int(r["round"]), "name": r["raceName"]} for r in races]

        result = {
            "season": year if year != "current" else races[0]["season"] if races else "2025",
            "rounds_completed": rounds_completed,
            "standings": drivers,
        }
        cache.set(cache_key, result, SCHEDULE_CACHE_TTL)
        return result
    except Exception as e:
        stale = cache.get_stale(cache_key)
        if stale:
            stale["is_stale"] = True
            return stale
        return {"season": year, "rounds_completed": [], "standings": [], "is_stale": True, "error": str(e)}


@router.get("/standings/constructors")
async def constructor_standings(request: Request, year: str = Query("current")):
    cache_key = f"constructor_standings:{year}"
    cached = cache.get(cache_key)
    if cached:
        return cached

    try:
        client = request.app.state.http_client
        standings_raw, races = await asyncio.gather(
            jolpica.get_constructor_standings(client, year),
            jolpica.get_race_results(client, year),
        )

        progression = _build_constructor_progression(races)

        constructors = []
        for entry in standings_raw:
            constructor = entry.get("Constructor", {})
            cid = constructor.get("constructorId", "")

            constructors.append({
                "position": int(entry.get("position", 0)),
                "constructor_id": cid,
                "name": constructor.get("name", ""),
                "nationality": constructor.get("nationality", ""),
                "points": float(entry.get("points", 0)),
                "wins": int(entry.get("wins", 0)),
                "progression": progression.get(cid, []),
            })

        rounds_completed = [{"round": int(r["round"]), "name": r["raceName"]} for r in races]

        result = {
            "season": year if year != "current" else races[0]["season"] if races else "2025",
            "rounds_completed": rounds_completed,
            "standings": constructors,
        }
        cache.set(cache_key, result, SCHEDULE_CACHE_TTL)
        return result
    except Exception as e:
        stale = cache.get_stale(cache_key)
        if stale:
            stale["is_stale"] = True
            return stale
        return {"season": year, "rounds_completed": [], "standings": [], "is_stale": True, "error": str(e)}
