"""
Race Simulation — full race GPS + race positions + pit stops from OpenF1.
Session 9523 = 2024 Monaco Grand Prix (78 laps, Leclerc wins).

First load: ~90 s while fetching ~2 h of GPS data.  Cached 24 h after that.
"""

import asyncio
from datetime import datetime, timezone
from fastapi import APIRouter, Request, HTTPException

from cache import cache
from config import OPENF1_BASE_URL

router = APIRouter()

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
        # Full race window — race ends ~15:25 UTC; fetch to 15:30 for full coverage
        "race_start_approx": "2024-05-26T13:00:00Z",
        "race_end_approx":   "2024-05-26T15:30:00Z",
        # Track outline: 4 min of LEC to capture 3+ complete Monaco laps
        "outline_driver": 16,
        "outline_start":  "2024-05-26T13:00:00Z",
        "outline_end":    "2024-05-26T13:04:00Z",
        # Top 6 drivers for GPS track-map animation (keeps data manageable)
        "featured_drivers": [16, 81, 55, 4, 63, 1],  # LEC PIA SAI NOR RUS VER
        # Monaco 2024 starting grid — required because LEC/PIA held P1/P2 all race
        # so they have zero position-change events in the OpenF1 data.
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

# GPS frames sampled every N seconds — balances smoothness vs payload size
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
                 timeout: float = 90.0) -> list:
    """GET a JSON list from OpenF1 with retry on HTTP 429."""
    resp = None
    for attempt in range(retries):
        try:
            resp = await client.get(url, timeout=timeout)
        except Exception:
            await asyncio.sleep(backoff)
            continue
        if resp.status_code != 429:
            break
        await asyncio.sleep(backoff * (attempt + 1))
    if resp is None or resp.status_code != 200:
        return []
    try:
        return resp.json()
    except Exception:
        return []


# ── Routes ────────────────────────────────────────────────────────────────────

@router.get("/simulation/sessions")
async def get_sessions():
    return SESSIONS


@router.get("/simulation/race/{session_key}")
async def get_race_simulation(session_key: int, request: Request):
    if session_key not in RACE_CONFIG:
        raise HTTPException(status_code=404, detail="Session not supported for simulation")

    cache_key = f"sim_v4:{session_key}"
    if (cached := cache.get(cache_key)) is not None:
        return cached

    client = request.app.state.http_client
    cfg = RACE_CONFIG[session_key]

    # ── 1. Drivers ────────────────────────────────────────────────────────────
    drivers_raw = await _fetch(client, f"{OPENF1_BASE_URL}/drivers?session_key={session_key}")
    driver_map: dict[int, dict] = {}
    for d in drivers_raw:
        n = d.get("driver_number")
        if n and n not in driver_map:
            driver_map[n] = d
    if not driver_map:
        raise HTTPException(status_code=502, detail="Failed to fetch drivers from OpenF1")

    # ── 2. Track outline (early-race LEC, 3+ full laps) ──────────────────────
    outline_raw = await _fetch(
        client,
        f"{OPENF1_BASE_URL}/location"
        f"?session_key={session_key}"
        f"&driver_number={cfg['outline_driver']}"
        f"&date>{cfg['outline_start']}"
        f"&date<{cfg['outline_end']}",
    )
    track_outline = [
        {"x": int(p["x"]), "y": int(p["y"])}
        for p in outline_raw if p.get("x") is not None
    ]

    # ── 3. Laps (LEC) → T0 + lap timestamps ──────────────────────────────────
    laps_raw = await _fetch(
        client,
        f"{OPENF1_BASE_URL}/laps"
        f"?session_key={session_key}"
        f"&driver_number={cfg['outline_driver']}",
    )
    race_laps = sorted(
        [l for l in laps_raw if l.get("lap_number", 0) >= 1 and l.get("date_start")],
        key=lambda l: l["lap_number"],
    )
    if race_laps:
        t0 = _parse_iso(race_laps[0]["date_start"])  # lap 1 start = lights out
    else:
        t0 = _parse_iso(cfg["race_start_approx"])

    total_laps: int = race_laps[-1]["lap_number"] if race_laps else 78
    lap_timestamps: list[int] = [_to_t(l["date_start"], t0) for l in race_laps]

    # ── 4. Race positions (all drivers, full race) ────────────────────────────
    pos_raw = await _fetch(
        client,
        f"{OPENF1_BASE_URL}/position?session_key={session_key}",
    )
    position_events: list[dict] = []
    for rec in sorted(pos_raw, key=lambda r: r.get("date", "")):
        t = _to_t(rec["date"], t0)
        num = str(rec.get("driver_number", ""))
        pos = rec.get("position")
        if t >= 0 and num and pos is not None:
            position_events.append({"t": t, "driver": num, "pos": int(pos)})

    # ── 5. Pit stops ──────────────────────────────────────────────────────────
    pit_raw = await _fetch(
        client,
        f"{OPENF1_BASE_URL}/pit?session_key={session_key}",
    )
    pit_stops: list[dict] = []
    for rec in pit_raw:
        num = str(rec.get("driver_number", ""))
        lap = rec.get("lap_number")
        date = rec.get("date", "")
        dur = float(rec.get("pit_duration") or 25)
        # Filter out formation-lap pre-race pit entries (duration > 120 s)
        # and implausibly short ones (< 10 s). Real Monaco stops are 22–35 s.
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

    # ── 6. Full-race GPS for featured drivers (sequential, 5-second sampling) ─
    # Sequential fetches with pacing to stay under OpenF1 rate limits.
    # Each request fetches ~2 h of GPS at 3.7 Hz (≈21 k raw records / driver).
    frames_map: dict[int, dict[str, dict]] = {}  # bucket_t → {driver_str: {x,y}}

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
        await asyncio.sleep(0.5)  # gentle pacing between drivers

    frames: list[dict] = [
        {"t": t, "positions": pos}
        for t, pos in sorted(frames_map.items())
    ]

    # ── 7. Inject starting-grid position events for drivers with no early data ─
    # OpenF1 only emits position *changes*; drivers who never change position
    # (LEC/PIA held P1/P2 all race at Monaco) have zero events.  We add synthetic
    # t=-1 entries from the hardcoded starting grid so every driver has a valid
    # initial position in the frontend race-order panel.
    grid = cfg.get("starting_grid", {})
    if grid:
        covered_early = {ev["driver"] for ev in position_events if ev["t"] <= 90}
        synthetic: list[dict] = []
        for num, pos in grid.items():
            if str(num) not in covered_early:
                synthetic.append({"t": -1, "driver": str(num), "pos": pos})
        if synthetic:
            position_events = sorted(synthetic + position_events, key=lambda e: e["t"])

    # ── 8. Drivers list ───────────────────────────────────────────────────────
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

    # duration_s = actual race end time (last lap start + estimated lap duration)
    # so the slider and finished-flag both align with the race finish, not GPS end.
    if len(lap_timestamps) >= 4:
        # Use laps 3..N to compute average (laps 1-2 may be formation-lap anomalies)
        avg_lap = (lap_timestamps[-1] - lap_timestamps[2]) / max(1, len(lap_timestamps) - 3)
        duration_s = lap_timestamps[-1] + int(avg_lap * 1.15)
    elif frames:
        duration_s = frames[-1]["t"]
    else:
        duration_s = total_laps * 75

    payload = {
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
    return payload
