"""
Disk-based persistence layer for GPS race data.

Saves fetched race payloads to .gps_cache/<session_key>.json so they survive
server restarts. Errors are silently swallowed — disk failures never crash the app.
"""
import json
from pathlib import Path

_CACHE_DIR = Path(__file__).parent / ".gps_cache"


def save(session_key: int, payload: dict) -> None:
    try:
        _CACHE_DIR.mkdir(exist_ok=True)
        (_CACHE_DIR / f"{session_key}.json").write_text(
            json.dumps(payload, separators=(",", ":"))
        )
    except Exception:
        pass


def load(session_key: int) -> dict | None:
    p = _CACHE_DIR / f"{session_key}.json"
    if not p.exists():
        return None
    try:
        return json.loads(p.read_text())
    except Exception:
        return None


def list_cached() -> list[int]:
    if not _CACHE_DIR.exists():
        return []
    keys = []
    for f in _CACHE_DIR.glob("*.json"):
        try:
            keys.append(int(f.stem))
        except ValueError:
            pass
    return keys
