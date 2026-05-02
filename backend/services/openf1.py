import httpx

from config import OPENF1_BASE_URL
from openf1_auth import auth_headers


async def get_current_session(client: httpx.AsyncClient) -> list[dict]:
    resp = await client.get(
        f"{OPENF1_BASE_URL}/sessions",
        params={"session_key": "latest"},
        headers=await auth_headers(client),
    )
    resp.raise_for_status()
    return resp.json()


async def get_drivers(client: httpx.AsyncClient, session_key: int) -> list[dict]:
    resp = await client.get(
        f"{OPENF1_BASE_URL}/drivers",
        params={"session_key": session_key},
        headers=await auth_headers(client),
    )
    resp.raise_for_status()
    return resp.json()


async def get_positions(client: httpx.AsyncClient, session_key: int) -> list[dict]:
    resp = await client.get(
        f"{OPENF1_BASE_URL}/position",
        params={"session_key": session_key},
        headers=await auth_headers(client),
    )
    resp.raise_for_status()
    return resp.json()


async def get_intervals(client: httpx.AsyncClient, session_key: int) -> list[dict]:
    resp = await client.get(
        f"{OPENF1_BASE_URL}/intervals",
        params={"session_key": session_key},
        headers=await auth_headers(client),
    )
    resp.raise_for_status()
    return resp.json()


async def get_laps(client: httpx.AsyncClient, session_key: int) -> list[dict]:
    resp = await client.get(
        f"{OPENF1_BASE_URL}/laps",
        params={"session_key": session_key},
        headers=await auth_headers(client),
    )
    resp.raise_for_status()
    return resp.json()


async def get_stints(client: httpx.AsyncClient, session_key: int) -> list[dict]:
    resp = await client.get(
        f"{OPENF1_BASE_URL}/stints",
        params={"session_key": session_key},
        headers=await auth_headers(client),
    )
    resp.raise_for_status()
    return resp.json()


async def get_pit(client: httpx.AsyncClient, session_key: int) -> list[dict]:
    resp = await client.get(
        f"{OPENF1_BASE_URL}/pit",
        params={"session_key": session_key},
        headers=await auth_headers(client),
    )
    resp.raise_for_status()
    return resp.json()


async def get_race_control(client: httpx.AsyncClient, session_key: int) -> list[dict]:
    resp = await client.get(
        f"{OPENF1_BASE_URL}/race_control",
        params={"session_key": session_key},
        headers=await auth_headers(client),
    )
    resp.raise_for_status()
    return resp.json()
