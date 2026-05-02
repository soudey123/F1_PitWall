"""
OpenF1 JWT authentication helper.

OpenF1 uses Firebase-backed JWT tokens (1-hour TTL).
This module fetches a fresh token on first use and auto-refreshes
5 minutes before expiry so long-running simulation fetches never hit a 401.
"""

import asyncio
import time
import os
import logging

logger = logging.getLogger(__name__)

OPENF1_TOKEN_URL = "https://api.openf1.org/token"

_token: str = ""
_token_expires_at: float = 0.0
_refresh_lock = asyncio.Lock()


def _credentials() -> tuple[str, str]:
    email = os.getenv("OPENF1_EMAIL", "")
    password = os.getenv("OPENF1_PASSWORD", "")
    return email, password


def is_configured() -> bool:
    email, password = _credentials()
    return bool(email and password)


async def _fetch_token(client) -> None:
    global _token, _token_expires_at
    email, password = _credentials()
    if not email or not password:
        raise RuntimeError("OPENF1_EMAIL / OPENF1_PASSWORD secrets are not set")

    resp = await client.post(
        OPENF1_TOKEN_URL,
        data={"username": email, "password": password},
        headers={"Content-Type": "application/x-www-form-urlencoded"},
        timeout=30.0,
    )
    if resp.status_code != 200:
        raise RuntimeError(f"OpenF1 token exchange failed ({resp.status_code}): {resp.text[:200]}")

    body = resp.json()
    _token = body["access_token"]
    expires_in = int(body.get("expires_in", 3600))
    _token_expires_at = time.monotonic() + expires_in - 300  # refresh 5 min early
    logger.info("OpenF1 JWT obtained, valid for %s s", expires_in)


async def get_token(client) -> str:
    """Return a valid Bearer token, refreshing if needed."""
    global _token, _token_expires_at

    if _token and time.monotonic() < _token_expires_at:
        return _token

    async with _refresh_lock:
        # Double-check after acquiring the lock
        if _token and time.monotonic() < _token_expires_at:
            return _token
        await _fetch_token(client)
        return _token


async def auth_headers(client) -> dict:
    """Return Authorization header dict for OpenF1 requests."""
    if not is_configured():
        return {}
    token = await get_token(client)
    return {"Authorization": f"Bearer {token}"}
