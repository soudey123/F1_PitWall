from pydantic import BaseModel


class NextSession(BaseModel):
    name: str
    start_time: str
    meeting_name: str
    circuit_name: str | None = None


class SessionResponse(BaseModel):
    session_key: int | None = None
    session_name: str = ""
    session_type: str = ""
    status: str = "unknown"
    meeting_name: str = ""
    circuit_short_name: str = ""
    country_name: str = ""
    date_start: str | None = None
    date_end: str | None = None
    next_session: NextSession | None = None
    is_stale: bool = False


class LeaderboardEntry(BaseModel):
    position: int
    driver_number: int
    driver_name: str
    full_name: str
    team_name: str
    team_colour: str
    headshot_url: str | None = None
    country_code: str = ""
    gap_to_leader: float | str | None = None
    interval: float | str | None = None
    last_lap_time: float | None = None
    lap_number: int | None = None
    tyre_compound: str | None = None
    tyre_age: int | None = None
    is_pit_out: bool = False


class LeaderboardResponse(BaseModel):
    session_key: int
    entries: list[LeaderboardEntry]
    is_stale: bool = False


class PitStop(BaseModel):
    driver_number: int
    driver_name: str
    team_colour: str
    lap_number: int
    stop_duration: float | None = None
    compound_in: str | None = None
    compound_out: str | None = None


class PitStopsResponse(BaseModel):
    session_key: int
    stops: list[PitStop]
    is_stale: bool = False


class RaceControlMessage(BaseModel):
    date: str | None = None
    category: str | None = None
    flag: str | None = None
    message: str | None = None
    lap_number: int | None = None
    scope: str | None = None
    sector: int | None = None


class RaceControlResponse(BaseModel):
    session_key: int
    active_flag: str | None = None
    messages: list[RaceControlMessage]
    is_stale: bool = False
