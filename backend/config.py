import os
from pathlib import Path

# Auto-load .env in local development (ignored in production where env vars
# are set directly via Replit Secrets or host environment)
_env_path = Path(__file__).parent / ".env"
if _env_path.exists():
    for _line in _env_path.read_text().splitlines():
        _line = _line.strip()
        if _line and not _line.startswith("#") and "=" in _line:
            _k, _v = _line.split("=", 1)
            _k, _v = _k.strip(), _v.strip()
            # Only set if not already provided by the host environment
            # (allows Replit Secrets / real env vars to take precedence)
            if not os.environ.get(_k):
                os.environ[_k] = _v

OPENF1_BASE_URL = "https://api.openf1.org/v1"
JOLPICA_BASE_URL = "https://api.jolpi.ca/ergast/f1"

# Cache TTLs in seconds
LIVE_CACHE_TTL = 5
SCHEDULE_CACHE_TTL = 3600       # 1 hour — schedule/race data
DRIVERS_CACHE_TTL = 3600        # 1 hour
HISTORY_CACHE_TTL = 86400       # 24 hours — historical data never changes
WIKI_TEAMS_CACHE_TTL = 86400    # 24 hours — team/driver rosters change once a season
WIKI_DRIVER_CACHE_TTL = 604800  # 7 days — career stats are permanent history

ANTHROPIC_API_KEY = os.getenv("ANTHROPIC_API_KEY", "")
