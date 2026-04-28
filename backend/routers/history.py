import asyncio

from fastapi import APIRouter, Query, Request

from cache import cache
from config import HISTORY_CACHE_TTL, SCHEDULE_CACHE_TTL
from services import jolpica

router = APIRouter()

POINTS_SYSTEM = {
    1: 25, 2: 18, 3: 15, 4: 12, 5: 10,
    6: 8, 7: 6, 8: 4, 9: 2, 10: 1
}


@router.get("/history/champions")
async def championship_history(request: Request):
    """All drivers' championship winners from 1950 to present."""
    cache_key = "history:champions"
    cached = cache.get(cache_key)
    if cached:
        return cached

    try:
        client = request.app.state.http_client
        data = await jolpica.get_all_champions(client)
        cache.set(cache_key, data, HISTORY_CACHE_TTL)
        return data
    except Exception as e:
        stale = cache.get_stale(cache_key)
        if stale:
            return stale
        return {"champions": [], "error": str(e)}


@router.get("/history/alltime-wins")
async def alltime_win_leaders(request: Request, limit: int = Query(25, le=50)):
    """All-time race win leaders."""
    cache_key = f"history:alltime_wins:{limit}"
    cached = cache.get(cache_key)
    if cached:
        return cached

    try:
        client = request.app.state.http_client
        data = await jolpica.get_alltime_win_leaders(client, limit)
        cache.set(cache_key, data, HISTORY_CACHE_TTL)
        return data
    except Exception as e:
        stale = cache.get_stale(cache_key)
        if stale:
            return stale
        return {"leaders": [], "error": str(e)}


@router.get("/history/season/{year}")
async def season_results(year: int, request: Request):
    """Full season results for a given year."""
    cache_key = f"history:season:{year}"
    cached = cache.get(cache_key)
    if cached:
        return cached

    try:
        client = request.app.state.http_client
        races, driver_standings, constructor_standings = await asyncio.gather(
            jolpica.get_race_results(client, year),
            jolpica.get_driver_standings(client, year),
            jolpica.get_constructor_standings(client, year),
        )

        result = {
            "year": year,
            "races": [
                {
                    "round": r.get("round"),
                    "name": r.get("raceName"),
                    "circuit": r.get("Circuit", {}).get("circuitName"),
                    "country": r.get("Circuit", {}).get("Location", {}).get("country"),
                    "date": r.get("date"),
                    "winner_code": r["Results"][0]["Driver"].get("code") if r.get("Results") else None,
                    "winner_name": f"{r['Results'][0]['Driver']['givenName']} {r['Results'][0]['Driver']['familyName']}" if r.get("Results") else None,
                    "winner_team": r["Results"][0]["Constructor"]["name"] if r.get("Results") else None,
                    "fastest_lap": r["Results"][0].get("FastestLap", {}).get("Time", {}).get("time")
                    if r.get("Results") and r["Results"][0].get("FastestLap", {}).get("rank") == "1"
                    else None,
                }
                for r in races
            ],
            "driver_champion": driver_standings[0] if driver_standings else None,
            "constructor_champion": constructor_standings[0] if constructor_standings else None,
        }
        cache.set(cache_key, result, SCHEDULE_CACHE_TTL)
        return result
    except Exception as e:
        stale = cache.get_stale(cache_key)
        if stale:
            return stale
        return {"year": year, "races": [], "error": str(e)}


@router.get("/history/driver/{driver_id}/career")
async def driver_career(driver_id: str, request: Request):
    """Full career stats and season-by-season breakdown for a driver."""
    cache_key = f"history:driver:{driver_id}:career"
    cached = cache.get(cache_key)
    if cached:
        return cached

    try:
        client = request.app.state.http_client
        races = await jolpica.get_driver_results(client, driver_id, limit=500)

        seasons_data: dict[str, dict] = {}
        total_wins = total_podiums = total_poles = total_fl = total_dnfs = total_pts = 0

        for race in races:
            season = race.get("season", "")
            if season not in seasons_data:
                seasons_data[season] = {
                    "season": season,
                    "races": 0, "wins": 0, "podiums": 0,
                    "poles": 0, "points": 0, "dnfs": 0,
                    "teams": set(),
                }
            sd = seasons_data[season]
            for res in race.get("Results", []):
                pos = int(res.get("position", 99))
                status = res.get("status", "Finished")
                grid = int(res.get("grid", 99))
                pts = float(res.get("points", 0))
                sd["teams"].add(res.get("Constructor", {}).get("name", ""))
                sd["races"] += 1
                sd["points"] += pts
                total_pts += pts
                if pos == 1:
                    sd["wins"] += 1; total_wins += 1
                if pos <= 3:
                    sd["podiums"] += 1; total_podiums += 1
                if grid == 1:
                    sd["poles"] += 1; total_poles += 1
                fl = res.get("FastestLap", {})
                if fl.get("rank") == "1":
                    sd["dnfs"] += 0; total_fl += 1
                if "Ret" in status or status in ("Accident", "Collision", "Mechanical", "Engine", "Gearbox"):
                    sd["dnfs"] += 1; total_dnfs += 1

        # Serialise sets
        seasons_list = sorted(
            [{**v, "teams": sorted(v["teams"])} for v in seasons_data.values()],
            key=lambda x: x["season"],
        )

        profile = {
            "driver_id": driver_id,
            "career": {
                "seasons": len(seasons_data),
                "races": len(races),
                "wins": total_wins,
                "podiums": total_podiums,
                "poles": total_poles,
                "fastest_laps": total_fl,
                "dnfs": total_dnfs,
                "points": total_pts,
                "career_span": f"{min(seasons_data)}–{max(seasons_data)}" if seasons_data else "–",
            },
            "seasons": seasons_list,
        }
        cache.set(cache_key, profile, SCHEDULE_CACHE_TTL)
        return profile
    except Exception as e:
        stale = cache.get_stale(cache_key)
        if stale:
            return stale
        return {"driver_id": driver_id, "career": {}, "seasons": [], "error": str(e)}


@router.get("/history/head-to-head")
async def head_to_head(
    request: Request,
    driver1: str = Query(...),
    driver2: str = Query(...),
):
    """Head-to-head career stat comparison between two drivers."""
    cache_key = f"history:h2h:{driver1}:{driver2}"
    cached = cache.get(cache_key)
    if cached:
        return cached

    try:
        client = request.app.state.http_client
        results1, results2 = await asyncio.gather(
            jolpica.get_driver_results(client, driver1, limit=500),
            jolpica.get_driver_results(client, driver2, limit=500),
        )

        def aggregate(races: list[dict]) -> dict:
            wins = podiums = poles = fl = dnfs = pts = 0
            seasons: set[str] = set()
            for race in races:
                seasons.add(race.get("season", ""))
                for res in race.get("Results", []):
                    pos = int(res.get("position", 99))
                    status = res.get("status", "Finished")
                    grid = int(res.get("grid", 99))
                    pts += float(res.get("points", 0))
                    if pos == 1: wins += 1
                    if pos <= 3: podiums += 1
                    if grid == 1: poles += 1
                    if res.get("FastestLap", {}).get("rank") == "1": fl += 1
                    if "Ret" in status or status in ("Accident","Collision","Mechanical","Engine","Gearbox"): dnfs += 1
            return {
                "races": len(races),
                "seasons": sorted(seasons),
                "wins": wins, "podiums": podiums, "poles": poles,
                "fastest_laps": fl, "dnfs": dnfs, "points": pts,
            }

        result = {
            "driver1": {"id": driver1, **aggregate(results1)},
            "driver2": {"id": driver2, **aggregate(results2)},
        }
        cache.set(cache_key, result, SCHEDULE_CACHE_TTL)
        return result
    except Exception as e:
        return {"error": str(e)}


@router.get("/history/drivers/search")
async def search_drivers(q: str = Query(..., min_length=2), request: Request = None):
    """Search all-time drivers by name."""
    cache_key = "history:all_drivers"
    cached = cache.get(cache_key)
    if not cached:
        try:
            client = request.app.state.http_client
            cached = await jolpica.get_all_drivers(client)
            cache.set(cache_key, cached, SCHEDULE_CACHE_TTL)
        except Exception as e:
            return {"drivers": [], "error": str(e)}

    q_lower = q.lower()
    matches = [
        d for d in cached
        if q_lower in d.get("givenName", "").lower()
        or q_lower in d.get("familyName", "").lower()
        or q_lower in d.get("code", "").lower()
    ]
    return {"drivers": matches[:20]}
