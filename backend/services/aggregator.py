import asyncio
from datetime import datetime, timezone

import httpx

from services import openf1, jolpica


def _latest_per_driver(entries: list[dict], key: str = "driver_number") -> dict[int, dict]:
    """From a list of time-series entries, keep only the latest per driver."""
    result: dict[int, dict] = {}
    for entry in entries:
        driver_num = entry.get(key)
        if driver_num is not None:
            result[driver_num] = entry
    return result


async def build_leaderboard(client: httpx.AsyncClient, session_key: int) -> list[dict]:
    drivers_raw, positions_raw, intervals_raw, laps_raw, stints_raw = await asyncio.gather(
        openf1.get_drivers(client, session_key),
        openf1.get_positions(client, session_key),
        openf1.get_intervals(client, session_key),
        openf1.get_laps(client, session_key),
        openf1.get_stints(client, session_key),
    )

    drivers = _latest_per_driver(drivers_raw)
    positions = _latest_per_driver(positions_raw)
    intervals = _latest_per_driver(intervals_raw)
    laps = _latest_per_driver(laps_raw)
    stints = _latest_per_driver(stints_raw)

    entries = []
    for driver_num, driver in drivers.items():
        pos = positions.get(driver_num, {})
        intv = intervals.get(driver_num, {})
        lap = laps.get(driver_num, {})
        stint = stints.get(driver_num, {})

        position = pos.get("position")
        if position is None:
            continue

        entries.append({
            "position": position,
            "driver_number": driver_num,
            "driver_name": driver.get("name_acronym", ""),
            "full_name": driver.get("full_name", ""),
            "team_name": driver.get("team_name", ""),
            "team_colour": f"#{driver.get('team_colour', '666666')}",
            "headshot_url": driver.get("headshot_url"),
            "country_code": driver.get("country_code", ""),
            "gap_to_leader": intv.get("gap_to_leader"),
            "interval": intv.get("interval"),
            "last_lap_time": lap.get("lap_duration"),
            "lap_number": lap.get("lap_number"),
            "tyre_compound": stint.get("compound"),
            "tyre_age": stint.get("tyre_age_at_pit_out"),
            "is_pit_out": lap.get("is_pit_out_lap", False),
        })

    entries.sort(key=lambda e: (e["position"] is None, e["position"] or 999))
    return entries


async def build_pit_stops(client: httpx.AsyncClient, session_key: int) -> list[dict]:
    pit_raw, stints_raw, drivers_raw = await asyncio.gather(
        openf1.get_pit(client, session_key),
        openf1.get_stints(client, session_key),
        openf1.get_drivers(client, session_key),
    )

    drivers = _latest_per_driver(drivers_raw)

    # Build stint timeline per driver: list of (lap_start, compound)
    stint_timeline: dict[int, list[tuple[int, str]]] = {}
    for s in stints_raw:
        dn = s.get("driver_number")
        if dn is not None:
            stint_timeline.setdefault(dn, []).append(
                (s.get("lap_start", 0), s.get("compound", "UNKNOWN"))
            )
    for dn in stint_timeline:
        stint_timeline[dn].sort(key=lambda x: x[0])

    stops = []
    for pit in pit_raw:
        dn = pit.get("driver_number")
        driver = drivers.get(dn, {})
        pit_lap = pit.get("lap_number", 0)

        # Determine compound in/out from stint transitions
        compound_in = None
        compound_out = None
        timeline = stint_timeline.get(dn, [])
        for i, (lap_start, compound) in enumerate(timeline):
            if lap_start is not None and lap_start >= pit_lap:
                compound_out = compound
                if i > 0:
                    compound_in = timeline[i - 1][1]
                break

        stops.append({
            "driver_number": dn,
            "driver_name": driver.get("name_acronym", ""),
            "team_colour": f"#{driver.get('team_colour', '666666')}",
            "lap_number": pit_lap,
            "stop_duration": pit.get("pit_duration"),
            "compound_in": compound_in,
            "compound_out": compound_out,
        })

    stops.sort(key=lambda s: s.get("lap_number", 0), reverse=True)
    return stops


def compute_active_flag(messages: list[dict]) -> str | None:
    """Determine the current flag status from race control messages."""
    for msg in reversed(messages):
        flag = msg.get("flag")
        category = msg.get("category", "")
        message_text = (msg.get("message") or "").upper()

        if flag == "RED":
            return "RED"
        if "SAFETY CAR" in message_text and "VIRTUAL" not in message_text and "IN THIS LAP" not in message_text:
            return "SAFETY_CAR"
        if "VIRTUAL SAFETY CAR" in message_text and "ENDING" not in message_text:
            return "VSC"
        if flag == "GREEN" or "GREEN" in message_text:
            return "GREEN"
        if flag == "YELLOW":
            return "YELLOW"

    return None


async def _schedule_only_response(client: httpx.AsyncClient, now: datetime) -> dict:
    """Build a response using only Jolpica schedule when OpenF1 is unavailable."""
    result = {
        "session_key": None,
        "session_name": "",
        "session_type": "",
        "status": "finished",
        "meeting_name": "",
        "circuit_short_name": "",
        "country_name": "",
        "date_start": None,
        "date_end": None,
        "next_session": None,
        "is_stale": False,
    }
    try:
        races = await jolpica.get_schedule(client, now.year)
        for race in races:
            race_date_str = race.get("date", "")
            race_time_str = race.get("time", "14:00:00Z")
            try:
                race_dt = datetime.fromisoformat(
                    f"{race_date_str}T{race_time_str}".replace("Z", "+00:00")
                )
                if race_dt > now:
                    result["next_session"] = {
                        "name": "Race",
                        "start_time": race_dt.isoformat(),
                        "meeting_name": race.get("raceName", ""),
                        "circuit_name": race.get("Circuit", {}).get("circuitName", ""),
                    }
                    result["meeting_name"] = race.get("raceName", "")
                    break
            except (ValueError, TypeError):
                continue
    except Exception:
        pass
    return result


async def get_session_with_next(client: httpx.AsyncClient) -> dict:
    now = datetime.now(timezone.utc)

    # Try OpenF1 first; fall back to Jolpica-only if it fails
    try:
        session_list = await openf1.get_current_session(client)
    except Exception:
        session_list = []

    if not session_list:
        # OpenF1 unavailable — build response from Jolpica schedule alone
        return await _schedule_only_response(client, now)

    session = session_list[0]
    session_key = session.get("session_key")
    session_name = session.get("session_name", "")
    date_start = session.get("date_start")
    date_end = session.get("date_end")

    # Determine status
    status = "finished"
    if date_start and date_end:
        start = datetime.fromisoformat(date_start.replace("Z", "+00:00"))
        end = datetime.fromisoformat(date_end.replace("Z", "+00:00"))
        if now < start:
            status = "upcoming"
        elif now <= end:
            status = "active"

    result = {
        "session_key": session_key,
        "session_name": session_name,
        "session_type": session.get("session_type", ""),
        "status": status,
        "meeting_name": session.get("meeting_name", ""),
        "circuit_short_name": session.get("circuit_short_name", ""),
        "country_name": session.get("country_name", ""),
        "date_start": date_start,
        "date_end": date_end,
        "next_session": None,
        "is_stale": False,
    }

    # If not active, try to find next session from Jolpica schedule
    if status != "active":
        try:
            races = await jolpica.get_schedule(client, now.year)
            for race in races:
                race_date_str = race.get("date", "")
                race_time_str = race.get("time", "14:00:00Z")
                try:
                    race_dt = datetime.fromisoformat(
                        f"{race_date_str}T{race_time_str}".replace("Z", "+00:00")
                    )
                    if race_dt > now:
                        result["next_session"] = {
                            "name": "Race",
                            "start_time": race_dt.isoformat(),
                            "meeting_name": race.get("raceName", ""),
                            "circuit_name": race.get("Circuit", {}).get("circuitName", ""),
                        }
                        break
                except (ValueError, TypeError):
                    continue
        except Exception:
            pass

    return result
