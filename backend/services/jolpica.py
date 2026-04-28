import httpx

from config import JOLPICA_BASE_URL


async def get_schedule(client: httpx.AsyncClient, year: int) -> list[dict]:
    resp = await client.get(f"{JOLPICA_BASE_URL}/{year}.json")
    resp.raise_for_status()
    data = resp.json()
    return data.get("MRData", {}).get("RaceTable", {}).get("Races", [])


async def get_driver_standings(client: httpx.AsyncClient, year: int | str = "current") -> list[dict]:
    resp = await client.get(f"{JOLPICA_BASE_URL}/{year}/driverStandings.json")
    resp.raise_for_status()
    data = resp.json()
    lists = data.get("MRData", {}).get("StandingsTable", {}).get("StandingsLists", [])
    return lists[0].get("DriverStandings", []) if lists else []


async def get_constructor_standings(client: httpx.AsyncClient, year: int | str = "current") -> list[dict]:
    resp = await client.get(f"{JOLPICA_BASE_URL}/{year}/constructorStandings.json")
    resp.raise_for_status()
    data = resp.json()
    lists = data.get("MRData", {}).get("StandingsTable", {}).get("StandingsLists", [])
    return lists[0].get("ConstructorStandings", []) if lists else []


async def get_race_results(client: httpx.AsyncClient, year: int | str = "current") -> list[dict]:
    """Race results for a season — uses /results/1.json (winners only) to get all
    races in a single call without hitting pagination limits."""
    resp = await client.get(f"{JOLPICA_BASE_URL}/{year}/results/1.json", params={"limit": 100})
    resp.raise_for_status()
    data = resp.json()
    return data.get("MRData", {}).get("RaceTable", {}).get("Races", [])


async def get_circuit_history(client: httpx.AsyncClient, circuit_id: str, limit: int = 10) -> list[dict]:
    """Historical race results at a specific circuit."""
    resp = await client.get(f"{JOLPICA_BASE_URL}/circuits/{circuit_id}/results.json", params={"limit": limit})
    resp.raise_for_status()
    data = resp.json()
    return data.get("MRData", {}).get("RaceTable", {}).get("Races", [])


async def get_current_drivers(client: httpx.AsyncClient) -> list[dict]:
    """All drivers in the current season."""
    resp = await client.get(f"{JOLPICA_BASE_URL}/current/drivers.json", params={"limit": 100})
    resp.raise_for_status()
    data = resp.json()
    return data.get("MRData", {}).get("DriverTable", {}).get("Drivers", [])


async def get_driver_results(client: httpx.AsyncClient, driver_id: str, limit: int = 100) -> list[dict]:
    """All race results for a single driver — paginates at 100/page (Jolpica hard cap)."""
    import asyncio

    all_races: list[dict] = []
    page_size = 100
    offset = 0

    while True:
        # Inline 429-retry to support URL params
        delay = 2.0
        for _ in range(4):
            resp = await client.get(
                f"{JOLPICA_BASE_URL}/drivers/{driver_id}/results.json",
                params={"limit": page_size, "offset": offset},
                timeout=10.0,
            )
            if resp.status_code != 429:
                break
            await asyncio.sleep(delay)
            delay = min(delay * 2, 30.0)

        resp.raise_for_status()
        data = resp.json()
        races = data.get("MRData", {}).get("RaceTable", {}).get("Races", [])
        total = int(data.get("MRData", {}).get("total", 0))
        all_races.extend(races)
        offset += page_size
        if offset >= total or not races:
            break
        await asyncio.sleep(0.3)

    return all_races


async def _fetch_with_retry(client: httpx.AsyncClient, url: str, max_retries: int = 4) -> httpx.Response:
    """GET request with retry on 429 rate-limit responses."""
    import asyncio

    delay = 2.0
    for attempt in range(max_retries):
        resp = await client.get(url, timeout=10.0)
        if resp.status_code == 429:
            retry_after = float(resp.headers.get("Retry-After", delay))
            await asyncio.sleep(retry_after)
            delay = min(delay * 2, 30.0)
            continue
        resp.raise_for_status()
        return resp
    raise httpx.HTTPStatusError("Max retries exceeded", request=resp.request, response=resp)


async def get_all_champions(client: httpx.AsyncClient) -> dict:
    """All drivers' championship winners from 1950 to present.
    Fetches sequentially with 429 retry logic. Cached 24h so rarely called.
    """
    import asyncio
    from datetime import datetime

    current_year = datetime.now().year
    years = list(range(1950, current_year + 1))
    champions = []

    for y in years:
        try:
            resp = await _fetch_with_retry(client, f"{JOLPICA_BASE_URL}/{y}/driverStandings.json")
            data = resp.json()
            lists = data.get("MRData", {}).get("StandingsTable", {}).get("StandingsLists", [])
            if not lists or not lists[0].get("DriverStandings"):
                await asyncio.sleep(0.3)
                continue
            champ = lists[0]["DriverStandings"][0]
            driver = champ.get("Driver", {})
            constructors = champ.get("Constructors", [{}])
            champions.append({
                "season": str(y),
                "driver_id": driver.get("driverId", ""),
                "code": driver.get("code", ""),
                "given_name": driver.get("givenName", ""),
                "family_name": driver.get("familyName", ""),
                "nationality": driver.get("nationality", ""),
                "team": constructors[0].get("name", "") if constructors else "",
                "points": float(champ.get("points", 0)),
                "wins": int(champ.get("wins", 0)),
            })
            # Pace requests to ~3/sec to stay inside rate limits
            await asyncio.sleep(0.35)
        except Exception:
            await asyncio.sleep(0.35)
            continue

    champions.sort(key=lambda x: x["season"])
    return {"champions": champions, "total": len(champions)}


async def get_alltime_win_leaders(client: httpx.AsyncClient, limit: int = 25) -> dict:
    """Aggregate all-time race win counts per driver."""
    import asyncio

    win_counts: dict[str, dict] = {}
    offset = 0
    page_size = 100

    while offset < 1300:  # ~1155 total wins as of end-2026
        delay = 2.0
        for _ in range(4):
            resp = await client.get(
                f"{JOLPICA_BASE_URL}/results/1.json",
                params={"limit": page_size, "offset": offset},
                timeout=10.0,
            )
            if resp.status_code != 429:
                break
            await asyncio.sleep(delay)
            delay = min(delay * 2, 30.0)

        resp.raise_for_status()
        data = resp.json()
        races = data.get("MRData", {}).get("RaceTable", {}).get("Races", [])
        if not races:
            break

        for race in races:
            for result in race.get("Results", []):
                driver = result.get("Driver", {})
                did = driver.get("driverId", "")
                if not did:
                    continue
                if did not in win_counts:
                    win_counts[did] = {
                        "driver_id": did,
                        "code": driver.get("code", ""),
                        "given_name": driver.get("givenName", ""),
                        "family_name": driver.get("familyName", ""),
                        "nationality": driver.get("nationality", ""),
                        "wins": 0,
                        "first_win_season": race.get("season", ""),
                        "last_win_season": race.get("season", ""),
                    }
                win_counts[did]["wins"] += 1
                win_counts[did]["last_win_season"] = race.get("season", "")

        offset += page_size
        await asyncio.sleep(0.3)

    leaders = sorted(win_counts.values(), key=lambda x: x["wins"], reverse=True)[:limit]
    return {"leaders": leaders, "total_drivers": len(win_counts)}


async def get_all_drivers(client: httpx.AsyncClient) -> list[dict]:
    """All-time drivers list for search — paginates at 100/page (Jolpica cap)."""
    import asyncio

    all_drivers: list[dict] = []
    page_size = 100
    offset = 0

    while True:
        delay = 2.0
        for _ in range(4):
            resp = await client.get(
                f"{JOLPICA_BASE_URL}/drivers.json",
                params={"limit": page_size, "offset": offset},
                timeout=10.0,
            )
            if resp.status_code != 429:
                break
            await asyncio.sleep(delay)
            delay = min(delay * 2, 30.0)

        resp.raise_for_status()
        data = resp.json()
        drivers = data.get("MRData", {}).get("DriverTable", {}).get("Drivers", [])
        total = int(data.get("MRData", {}).get("total", 0))
        all_drivers.extend(drivers)
        offset += page_size
        if offset >= total or not drivers:
            break
        await asyncio.sleep(0.3)

    return all_drivers
