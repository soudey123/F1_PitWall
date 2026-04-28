import time
from typing import Any


class TTLCache:
    def __init__(self):
        self._store: dict[str, tuple[Any, float]] = {}

    def get(self, key: str) -> Any | None:
        if key in self._store:
            value, expiry = self._store[key]
            if time.time() < expiry:
                return value
            del self._store[key]
        return None

    def get_stale(self, key: str) -> Any | None:
        """Return cached value even if expired (for graceful degradation)."""
        if key in self._store:
            return self._store[key][0]
        return None

    def set(self, key: str, value: Any, ttl: float) -> None:
        self._store[key] = (value, time.time() + ttl)


cache = TTLCache()
