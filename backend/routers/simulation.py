"""
Race Simulation — full race GPS + race positions + pit stops from OpenF1.
Session 9523 = 2024 Monaco Grand Prix (78 laps, Leclerc wins).

First load: ~90 s while fetching ~2 h of GPS data.  Cached 24 h after that.
The endpoint returns immediately with {"status":"loading"} on first call while
a background asyncio task fetches and caches the data.  The frontend polls
every 5 s until {"status":"ready",...} is returned.
"""

import asyncio
from datetime import datetime, timezone
from fastapi import APIRouter, Request, HTTPException

from cache import cache
from config import OPENF1_BASE_URL
from openf1_auth import auth_headers

router = APIRouter()

# ── Track in-progress background fetches (session_key → asyncio.Task) ─────────
_in_progress: dict[int, asyncio.Task] = {}

SESSIONS = [
    {
        "session_key": 9523,
        "name": "2024 Monaco Grand Prix",
        "circuit": "Circuit de Monaco",
        "country": "Monaco",
        "date": "2024-05-26",
        "winner": "Charles Leclerc",
        "laps": 78,
        "description": "Leclerc's home race triumph — a masterclass at the tightest street circuit.",
    }
]

RACE_CONFIG = {
    9523: {
        "race_start_approx": "2024-05-26T13:00:00Z",
        "race_end_approx":   "2024-05-26T15:30:00Z",
        "outline_driver": 16,
        "outline_start":  "2024-05-26T13:00:00Z",
        "outline_end":    "2024-05-26T13:04:00Z",
        "featured_drivers": [16, 81, 55, 4, 63, 1],
        "starting_grid": {
            16:  1, 81:  2, 55:  3,  4:  4, 63:  5,  1:  6,
            44:  7, 22:  8, 23:  9, 10: 10, 18: 11,
             3: 12, 14: 13,  2: 14, 77: 15, 31: 16,
            24: 17, 27: 18, 20: 19, 11: 20,
        },
    }
}

TEAM_COLOURS = {
    "Red Bull Racing": "3671C6", "Ferrari": "E8002D",  "Mercedes": "27F4D2",
    "McLaren": "FF8000",        "Aston Martin": "229971", "Alpine": "FF87BC",
    "Williams": "64C4FF",       "RB": "6692FF",           "Kick Sauber": "52E252",
    "Haas F1 Team": "B6BABD",
}
FALLBACK_COLOUR = "FFFFFF"

GPS_SAMPLE_INTERVAL = 5


# ── Helpers ───────────────────────────────────────────────────────────────────

def _parse_iso(s: str) -> datetime:
    s = s.rstrip("Z").replace("+00:00", "")
    if "." in s:
        s = s[: s.index(".")]
    return datetime.fromisoformat(s).replace(tzinfo=timezone.utc)


def _to_t(iso: str, t0: datetime) -> int:
    try:
        return int((_parse_iso(iso) - t0).total_seconds())
    except Exception:
        return -9999


async def _fetch(client, url: str, retries: int = 3, backoff: float = 3.0,
                 timeout: float = 90.0, raise_on_error: bool = False,
                 headers: dict | None = None) -> list:
    resp = None
    for attempt in range(retries):
        try:
            resp = await client.get(url, timeout=timeout, headers=headers or {})
        except Exception:
            await asyncio.sleep(backoff)
            continue
        if resp.status_code == 429:
            await asyncio.sleep(backoff * (attempt + 1))
            continue
        break
    if resp is None:
        if raise_on_error:
            raise RuntimeError("OpenF1 API unreachable after retries")
        return []
    if resp.status_code != 200:
        if raise_on_error:
            try:
                body = resp.json()
                detail = body.get("detail", str(body))
            except Exception:
                detail = resp.text[:300] or f"HTTP {resp.status_code}"
            raise RuntimeError(f"OpenF1 API returned {resp.status_code}: {detail}")
        return []
    try:
        return resp.json()
    except Exception:
        return []


# ── Background fetch task ─────────────────────────────────────────────────────

async def _build_and_cache(session_key: int, client) -> None:
    """Fetch all OpenF1 data and store in cache. Runs in the background."""
    cache_key = f"sim_v4:{session_key}"
    try:
        cfg = RACE_CONFIG[session_key]

        # Fetch auth headers once — token is cached/refreshed automatically
        hdrs = await auth_headers(client)

        # 1. Drivers (raise on error so the except block caches a proper error state)
        drivers_raw = await _fetch(
            client,
            f"{OPENF1_BASE_URL}/drivers?session_key={session_key}",
            raise_on_error=True,
            headers=hdrs,
        )
        driver_map: dict[int, dict] = {}
        for d in drivers_raw:
            n = d.get("driver_number")
            if n and n not in driver_map:
                driver_map[n] = d
        if not driver_map:
            raise RuntimeError("No driver data returned from OpenF1 for this session")

        # 2. Track outline
        outline_raw = await _fetch(
            client,
            f"{OPENF1_BASE_URL}/location"
            f"?session_key={session_key}"
            f"&driver_number={cfg['outline_driver']}"
            f"&date>{cfg['outline_start']}"
            f"&date<{cfg['outline_end']}",
            headers=hdrs,
        )
        track_outline = [
            {"x": int(p["x"]), "y": int(p["y"])}
            for p in outline_raw if p.get("x") is not None
        ]

        # 3. Laps → T0 + lap timestamps
        laps_raw = await _fetch(
            client,
            f"{OPENF1_BASE_URL}/laps"
            f"?session_key={session_key}"
            f"&driver_number={cfg['outline_driver']}",
            headers=hdrs,
        )
        race_laps = sorted(
            [l for l in laps_raw if l.get("lap_number", 0) >= 1 and l.get("date_start")],
            key=lambda l: l["lap_number"],
        )
        if race_laps:
            t0 = _parse_iso(race_laps[0]["date_start"])
        else:
            t0 = _parse_iso(cfg["race_start_approx"])

        total_laps: int = race_laps[-1]["lap_number"] if race_laps else 78
        lap_timestamps: list[int] = [_to_t(l["date_start"], t0) for l in race_laps]

        # 4. Race positions
        pos_raw = await _fetch(
            client,
            f"{OPENF1_BASE_URL}/position?session_key={session_key}",
            headers=hdrs,
        )
        position_events: list[dict] = []
        for rec in sorted(pos_raw, key=lambda r: r.get("date", "")):
            t = _to_t(rec["date"], t0)
            num = str(rec.get("driver_number", ""))
            pos = rec.get("position")
            if t >= 0 and num and pos is not None:
                position_events.append({"t": t, "driver": num, "pos": int(pos)})

        # 5. Pit stops
        pit_raw = await _fetch(
            client,
            f"{OPENF1_BASE_URL}/pit?session_key={session_key}",
            headers=hdrs,
        )
        pit_stops: list[dict] = []
        for rec in pit_raw:
            num = str(rec.get("driver_number", ""))
            lap = rec.get("lap_number")
            date = rec.get("date", "")
            dur = float(rec.get("pit_duration") or 25)
            if not (num and lap and date):
                continue
            if dur > 120 or dur < 10:
                continue
            t_in = _to_t(date, t0)
            if t_in >= 0:
                pit_stops.append({
                    "driver": num,
                    "lap": int(lap),
                    "t_in": t_in,
                    "t_out": t_in + int(dur),
                    "duration_s": int(dur),
                })

        # 6. GPS for featured drivers (sequential with pacing)
        frames_map: dict[int, dict[str, dict]] = {}

        for num in cfg["featured_drivers"]:
            if num not in driver_map:
                continue
            pts = await _fetch(
                client,
                f"{OPENF1_BASE_URL}/location"
                f"?session_key={session_key}"
                f"&driver_number={num}"
                f"&date>{cfg['race_start_approx']}"
                f"&date<{cfg['race_end_approx']}",
                headers=hdrs,
            )
            last_bucket = -1
            for p in sorted(pts, key=lambda x: x.get("date", "")):
                if p.get("x") is None:
                    continue
                t = _to_t(p["date"], t0)
                if t < 0:
                    continue
                bucket = (t // GPS_SAMPLE_INTERVAL) * GPS_SAMPLE_INTERVAL
                if bucket == last_bucket:
                    continue
                last_bucket = bucket
                if bucket not in frames_map:
                    frames_map[bucket] = {}
                frames_map[bucket][str(num)] = {"x": int(p["x"]), "y": int(p["y"])}
            await asyncio.sleep(0.5)

        frames: list[dict] = [
            {"t": t, "positions": pos}
            for t, pos in sorted(frames_map.items())
        ]

        # 7. Inject starting-grid positions
        grid = cfg.get("starting_grid", {})
        if grid:
            covered_early = {ev["driver"] for ev in position_events if ev["t"] <= 90}
            synthetic: list[dict] = []
            for num, pos in grid.items():
                if str(num) not in covered_early:
                    synthetic.append({"t": -1, "driver": str(num), "pos": pos})
            if synthetic:
                position_events = sorted(synthetic + position_events, key=lambda e: e["t"])

        # 8. Drivers list
        drivers_list = []
        for num in sorted(driver_map.keys()):
            d = driver_map[num]
            team = d.get("team_name", "")
            color = (d.get("team_colour") or TEAM_COLOURS.get(team, FALLBACK_COLOUR)).lstrip("#")
            drivers_list.append({
                "number": num,
                "code": d.get("name_acronym", str(num)),
                "team": team,
                "color": color,
            })

        if len(lap_timestamps) >= 4:
            avg_lap = (lap_timestamps[-1] - lap_timestamps[2]) / max(1, len(lap_timestamps) - 3)
            duration_s = lap_timestamps[-1] + int(avg_lap * 1.15)
        elif frames:
            duration_s = frames[-1]["t"]
        else:
            duration_s = total_laps * 75

        payload = {
            "status": "ready",
            "session_key": session_key,
            "name": next((s["name"] for s in SESSIONS if s["session_key"] == session_key), ""),
            "t0_iso": t0.isoformat(),
            "total_laps": total_laps,
            "duration_s": duration_s,
            "track_outline": track_outline,
            "drivers": drivers_list,
            "frames": frames,
            "position_events": position_events,
            "pit_stops": pit_stops,
            "lap_timestamps": lap_timestamps,
        }

        cache.set(cache_key, payload, ttl=86400)

    except Exception as e:
        # Store error so frontend can surface it; 5 min TTL so it retries automatically
        cache.set(cache_key, {"status": "error", "detail": str(e)}, ttl=300)
    finally:
        _in_progress.pop(session_key, None)


# ── Routes ────────────────────────────────────────────────────────────────────

@router.get("/simulation/sessions")
async def get_sessions():
    return SESSIONS


@router.get("/simulation/race/{session_key}")
async def get_race_simulation(session_key: int, request: Request):
    if session_key not in RACE_CONFIG:
        raise HTTPException(status_code=404, detail="Session not supported for simulation")

    cache_key = f"sim_v4:{session_key}"

    # Serve from cache if available
    if (cached := cache.get(cache_key)) is not None:
        return cached

    # Start background fetch if not already running
    if session_key not in _in_progress:
        task = asyncio.create_task(
            _build_and_cache(session_key, request.app.state.http_client)
        )
        _in_progress[session_key] = task

    return {"status": "loading"}
