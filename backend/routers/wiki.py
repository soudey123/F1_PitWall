import asyncio

from fastapi import APIRouter, Request

from cache import cache
from config import WIKI_TEAMS_CACHE_TTL, WIKI_DRIVER_CACHE_TTL
from data.teams import TEAMS
from services import jolpica

router = APIRouter()


@router.get("/wiki/teams")
async def get_teams(request: Request):
    cache_key = "wiki:teams"
    cached = cache.get(cache_key)
    if cached:
        return cached

    try:
        client = request.app.state.http_client

        # Fetch drivers + standings in parallel
        drivers_raw, standings_raw = await asyncio.gather(
            jolpica.get_current_drivers(client),
            jolpica.get_driver_standings(client, "current"),
        )

        # Primary map: standings (has constructor per driver who has raced)
        driver_team_map: dict[str, str] = {}
        for entry in standings_raw:
            did = entry.get("Driver", {}).get("driverId", "")
            constructors = entry.get("Constructors", [])
            if did and constructors:
                driver_team_map[did] = constructors[-1].get("constructorId", "")

        # Fallback: for drivers missing from standings (no races yet this season),
        # look them up individually via the constructors endpoint — run concurrently.
        missing = [
            d.get("driverId", "")
            for d in drivers_raw
            if d.get("driverId") and d.get("driverId") not in driver_team_map
        ]

        if missing:
            async def _lookup(did: str) -> tuple[str, str]:
                try:
                    resp = await client.get(
                        f"https://api.jolpi.ca/ergast/f1/current/drivers/{did}/constructors.json",
                        timeout=8.0,
                    )
                    resp.raise_for_status()
                    ctors = (
                        resp.json()
                        .get("MRData", {})
                        .get("ConstructorTable", {})
                        .get("Constructors", [])
                    )
                    return did, ctors[-1].get("constructorId", "") if ctors else ""
                except Exception:
                    return did, ""

            results = await asyncio.gather(*[_lookup(d) for d in missing])
            for did, cid in results:
                if cid:
                    driver_team_map[did] = cid

        # Bucket drivers by team
        drivers_by_team: dict[str, list[dict]] = {t["constructor_id"]: [] for t in TEAMS}
        for driver in drivers_raw:
            did = driver.get("driverId", "")
            cid = driver_team_map.get(did, "")
            if cid in drivers_by_team:
                drivers_by_team[cid].append({
                    "driver_id": did,
                    "code": driver.get("code", ""),
                    "given_name": driver.get("givenName", ""),
                    "family_name": driver.get("familyName", ""),
                    "nationality": driver.get("nationality", ""),
                    "permanent_number": driver.get("permanentNumber"),
                    "date_of_birth": driver.get("dateOfBirth"),
                    "url": driver.get("url", ""),
                })

        teams_out = [
            {**team, "drivers": drivers_by_team.get(team["constructor_id"], [])}
            for team in TEAMS
        ]

        result = {"teams": teams_out}
        cache.set(cache_key, result, WIKI_TEAMS_CACHE_TTL)
        return result

    except Exception as e:
        stale = cache.get_stale("wiki:teams")
        if stale:
            return stale
        return {"teams": TEAMS, "error": str(e)}


@router.get("/wiki/driver/{driver_id}")
async def get_driver_profile(driver_id: str, request: Request):
    cache_key = f"wiki:driver:{driver_id}"
    cached = cache.get(cache_key)
    if cached:
        return cached

    try:
        client = request.app.state.http_client
        results = await jolpica.get_driver_results(client, driver_id, limit=500)

        wins = podiums = poles = fastest_laps = dnfs = 0
        seasons: set[str] = set()
        teams_raced: set[str] = set()

        for race in results:
            season = race.get("season", "")
            seasons.add(season)
            for res in race.get("Results", []):
                pos = int(res.get("position", 99))
                status = res.get("status", "Finished")
                grid = int(res.get("grid", 99))
                teams_raced.add(res.get("Constructor", {}).get("name", ""))

                if pos == 1:
                    wins += 1
                if pos <= 3:
                    podiums += 1
                if grid == 1:
                    poles += 1
                fl = res.get("FastestLap", {})
                if fl.get("rank") == "1":
                    fastest_laps += 1
                if "Ret" in status or status in ("Accident", "Collision", "Mechanical", "Engine", "Gearbox"):
                    dnfs += 1

        profile = {
            "driver_id": driver_id,
            "races": len(results),
            "seasons": sorted(seasons),
            "wins": wins,
            "podiums": podiums,
            "poles": poles,
            "fastest_laps": fastest_laps,
            "dnfs": dnfs,
            "teams": sorted(teams_raced),
            "career_span": f"{min(seasons)}–{max(seasons)}" if seasons else "–",
        }
        cache.set(cache_key, profile, WIKI_DRIVER_CACHE_TTL)
        return profile

    except Exception as e:
        return {"driver_id": driver_id, "error": str(e)}
