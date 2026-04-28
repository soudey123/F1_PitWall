"""
Race Prediction Engine — weighted scoring model.

Default signal weights (overridable via factor_weights param):
  40% — Recent form (last 5 races, exponentially decayed by recency)
  30% — Current championship points (normalised)
  20% — Circuit-specific history (top-5 finishes at this circuit over last 10 years)
  10% — Constructor momentum (constructor standing relative to grid)

The raw score for each driver is converted to a win-probability estimate
via a softmax, then cascaded to produce top-10 predicted finishing positions.
"""

from __future__ import annotations

import json
import math
from datetime import datetime, timezone

import httpx


# Points awarded per finishing position (2010+ system)
POINTS_TABLE = {1: 25, 2: 18, 3: 15, 4: 12, 5: 10,
                6: 8, 7: 6, 8: 4, 9: 2, 10: 1}

# Broad circuit character tags used for constructor bonuses
CIRCUIT_TYPES: dict[str, str] = {
    "albert_park": "street_hybrid",
    "miami": "street",
    "villeneuve": "street",
    "monaco": "street",
    "baku": "street",
    "singapore": "street",
    "marina_bay": "street",
    "vegas": "street",
    "suzuka": "technical",
    "hungaroring": "technical",
    "catalunya": "technical",
    "madring": "technical",
    "zandvoort": "technical",
    "spa": "power",
    "monza": "power",
    "silverstone": "high_speed",
    "red_bull_ring": "high_speed",
    "losail": "high_speed",
    "americas": "mixed",
    "rodriguez": "mixed",
    "interlagos": "mixed",
    "yas_marina": "mixed",
    "shanghai": "mixed",
}

# Constructor type affinity bonuses (street vs power vs technical)
CONSTRUCTOR_TYPE_BONUS: dict[str, dict[str, float]] = {
    "mercedes":    {"street": 0.05, "power": 0.06, "technical": 0.04, "high_speed": 0.05},
    "ferrari":     {"street": 0.06, "power": 0.05, "technical": 0.05, "high_speed": 0.04},
    "mclaren":     {"street": 0.03, "power": 0.07, "technical": 0.05, "high_speed": 0.07},
    "red_bull":    {"street": 0.05, "power": 0.06, "technical": 0.07, "high_speed": 0.06},
    "aston_martin":{"street": 0.04, "power": 0.03, "technical": 0.05, "high_speed": 0.04},
    "alpine":      {"street": 0.03, "power": 0.03, "technical": 0.04, "high_speed": 0.03},
    "williams":    {"street": 0.02, "power": 0.04, "technical": 0.02, "high_speed": 0.04},
    "rb":          {"street": 0.03, "power": 0.03, "technical": 0.03, "high_speed": 0.03},
    "haas":        {"street": 0.04, "power": 0.03, "technical": 0.03, "high_speed": 0.03},
    "sauber":      {"street": 0.02, "power": 0.02, "technical": 0.02, "high_speed": 0.02},
    "kick_sauber": {"street": 0.02, "power": 0.02, "technical": 0.02, "high_speed": 0.02},
    "audi":        {"street": 0.02, "power": 0.02, "technical": 0.02, "high_speed": 0.02},
}

TYRE_STRATEGY: dict[str, dict] = {
    "street":       {"primary": "1-stop", "note": "Low deg street circuit — 1-stop expected optimal", "compounds": ["SOFT", "MEDIUM"]},
    "street_hybrid":{"primary": "1-stop", "note": "Low deg street hybrid — 1-stop likely, safety car risk", "compounds": ["SOFT", "MEDIUM"]},
    "power":        {"primary": "1-stop", "note": "Low deg power circuit — 1-stop on HARD likely", "compounds": ["MEDIUM", "HARD"]},
    "technical":    {"primary": "2-stop", "note": "High deg technical circuit — 2-stop expected", "compounds": ["SOFT", "MEDIUM", "HARD"]},
    "high_speed":   {"primary": "1-stop", "note": "Medium deg high-speed — 1-stop on MEDIUM/HARD", "compounds": ["MEDIUM", "HARD"]},
    "mixed":        {"primary": "2-stop", "note": "Mixed circuit — 2-stop possible, safety car can switch to 1-stop", "compounds": ["SOFT", "MEDIUM", "HARD"]},
}

DEFAULT_WEIGHTS: dict[str, float] = {
    "recent_form": 0.40,
    "championship_pts": 0.30,
    "circuit_history": 0.20,
    "constructor": 0.10,
}


def _normalise_weights(weights: dict[str, float]) -> dict[str, float]:
    total = sum(weights.values())
    if total == 0:
        return {k: 1.0 / len(weights) for k in weights}
    return {k: v / total for k, v in weights.items()}


def _recent_form_score(driver_code: str, driver_id: str, race_results: list[dict], n: int = 5) -> float:
    """
    Weighted average of recent finishing positions.
    Most recent race has weight 1.0, each prior race decays by 0.7.
    DNF = position 20 penalty.
    Returns a score 0..1 where 1 = consistently winning.
    """
    positions: list[tuple[int, str]] = []  # (position, status)

    for race in reversed(race_results):  # most recent first
        for result in race.get("Results", []):
            d = result.get("Driver", {})
            if d.get("code") == driver_code or d.get("driverId") == driver_id:
                pos = int(result.get("position", 20))
                status = result.get("status", "Finished")
                positions.append((pos, status))
                break

    if not positions:
        return 0.3  # no data → mid-grid default

    positions = positions[:n]
    total_weight = 0.0
    weighted_pos = 0.0
    decay = 1.0

    for pos, status in positions:
        effective_pos = 20 if "Ret" in status or status in ("Accident", "Collision", "Mechanical") else pos
        weighted_pos += decay * effective_pos
        total_weight += decay
        decay *= 0.7

    avg_pos = weighted_pos / total_weight  # lower = better
    # Normalise: P1 → 1.0, P20 → 0.0
    score = max(0.0, (20 - avg_pos) / 19)
    return score


def _championship_score(points: float, max_points: float) -> float:
    """Normalise championship points to 0..1."""
    if max_points == 0:
        return 0.0
    return min(1.0, points / max_points)


def _circuit_history_score(driver_code: str, driver_id: str, circuit_races: list[dict]) -> float:
    """
    Score based on historical top-5 finishes at this circuit.
    Win = 1.0, P2 = 0.8, P3 = 0.6, P4 = 0.4, P5 = 0.2, other = 0.
    Average over up to 5 most recent appearances.
    """
    finish_scores: list[float] = []
    score_map = {1: 1.0, 2: 0.8, 3: 0.6, 4: 0.4, 5: 0.2}

    for race in reversed(circuit_races):
        for result in race.get("Results", []):
            d = result.get("Driver", {})
            if d.get("code") == driver_code or d.get("driverId") == driver_id:
                pos = int(result.get("position", 20))
                finish_scores.append(score_map.get(pos, 0.0))
                break

    if not finish_scores:
        return 0.1  # no history → slight underdog

    return sum(finish_scores[:5]) / min(len(finish_scores), 5)


def _constructor_bonus(constructor_id: str, circuit_type: str) -> float:
    cid = constructor_id.lower().replace("-", "_").replace(" ", "_")
    bonuses = CONSTRUCTOR_TYPE_BONUS.get(cid, {})
    return bonuses.get(circuit_type, 0.03)


def _dnf_risk(driver_code: str, driver_id: str, race_results: list[dict], n: int = 5) -> float:
    """Fraction of last N races that ended in DNF/retirement."""
    dnf_count = 0
    total = 0
    for race in reversed(race_results):
        for result in race.get("Results", []):
            d = result.get("Driver", {})
            if d.get("code") == driver_code or d.get("driverId") == driver_id:
                status = result.get("status", "Finished")
                total += 1
                if "Ret" in status or status in ("Accident", "Collision", "Mechanical", "Engine", "Gearbox", "Hydraulics"):
                    dnf_count += 1
                break
        if total >= n:
            break
    return dnf_count / n if n > 0 else 0.0


def _experience_bonus(race_results: list[dict], driver_code: str, driver_id: str) -> float:
    """
    Estimate career experience from available data.
    Returns a small bonus (0..0.05) for drivers who appear to be veterans.
    We proxy experience by counting distinct seasons in race results; >5 seasons = veteran.
    """
    seasons_seen: set[str] = set()
    for race in race_results:
        season = race.get("season", "")
        for result in race.get("Results", []):
            d = result.get("Driver", {})
            if d.get("code") == driver_code or d.get("driverId") == driver_id:
                if season:
                    seasons_seen.add(season)
                break
    # >5 seasons → veteran bonus
    if len(seasons_seen) > 5:
        return 0.05
    return 0.0


def _softmax(scores: dict[str, float], temperature: float = 0.5) -> dict[str, float]:
    """Convert raw scores → win probabilities via softmax."""
    scaled = {k: v / temperature for k, v in scores.items()}
    max_val = max(scaled.values())
    exp_scores = {k: math.exp(v - max_val) for k, v in scaled.items()}
    total = sum(exp_scores.values())
    return {k: v / total for k, v in exp_scores.items()}


def _cascade_positions(win_probs: dict[str, float], scores: dict[str, float]) -> list[dict]:
    """
    Build predicted finishing order by cascading win-probability softmax.
    Simplified: sort by raw score (deterministic), assign confidence from win_prob distribution.
    """
    ordered = sorted(scores.keys(), key=lambda k: scores[k], reverse=True)

    results = []
    for i, driver_id in enumerate(ordered):
        pos = i + 1
        base_prob = win_probs.get(driver_id, 0.0)
        confidence = int(min(98, max(5, round(base_prob * 100 * (20 - i) / 3))))
        results.append({"driver_id": driver_id, "predicted_position": pos, "confidence": confidence})

    return results


def build_prediction(
    next_race: dict,
    driver_standings: list[dict],
    race_results: list[dict],
    circuit_history: list[dict],
    factor_weights: dict[str, float] | None = None,
) -> dict:
    """
    Main prediction builder. Returns full prediction payload.

    factor_weights keys: recent_form, championship_pts, circuit_history, constructor,
                         experience (bonus), dnf_risk (penalty flag).
    """
    circuit_id = next_race.get("Circuit", {}).get("circuitId", "")
    circuit_name = next_race.get("Circuit", {}).get("circuitName", "")
    circuit_type = CIRCUIT_TYPES.get(circuit_id, "mixed")

    # Resolve weights
    if factor_weights is None:
        weights = dict(DEFAULT_WEIGHTS)
    else:
        # Only carry the four core scoring keys; extras (experience, dnf_risk) handled separately
        core_keys = ["recent_form", "championship_pts", "circuit_history", "constructor"]
        core = {k: factor_weights.get(k, DEFAULT_WEIGHTS.get(k, 0.0)) for k in core_keys}
        weights = _normalise_weights(core)

    include_experience = factor_weights is not None and factor_weights.get("experience", 0.0) > 0
    include_dnf_penalty = factor_weights is not None and factor_weights.get("dnf_risk", 0.0) > 0

    max_points = max((float(s.get("points", 0)) for s in driver_standings), default=1.0) or 1.0

    driver_scores: dict[str, float] = {}
    driver_meta: dict[str, dict] = {}

    for standing in driver_standings:
        driver = standing.get("Driver", {})
        constructors = standing.get("Constructors", [{}])
        driver_id = driver.get("driverId", "")
        driver_code = driver.get("code", "")
        constructor_id = constructors[0].get("constructorId", "") if constructors else ""
        team_name = constructors[0].get("name", "") if constructors else ""
        points = float(standing.get("points", 0))

        form = _recent_form_score(driver_code, driver_id, race_results)
        champ = _championship_score(points, max_points)
        circuit = _circuit_history_score(driver_code, driver_id, circuit_history)
        bonus = _constructor_bonus(constructor_id, circuit_type)
        dnf_risk_val = _dnf_risk(driver_code, driver_id, race_results)

        raw_score = (
            weights["recent_form"] * form
            + weights["championship_pts"] * champ
            + weights["circuit_history"] * circuit
            + weights["constructor"] * bonus
        )

        # Experience bonus
        if include_experience:
            exp_bonus = _experience_bonus(race_results, driver_code, driver_id)
            raw_score += exp_bonus * factor_weights.get("experience", 0.05)  # type: ignore[index]

        # DNF risk penalty
        if include_dnf_penalty:
            raw_score = max(0.0, raw_score - dnf_risk_val * factor_weights.get("dnf_risk", 0.10))  # type: ignore[index]

        driver_scores[driver_id] = raw_score

        driver_meta[driver_id] = {
            "driver_id": driver_id,
            "code": driver_code,
            "given_name": driver.get("givenName", ""),
            "family_name": driver.get("familyName", ""),
            "team_name": team_name,
            "constructor_id": constructor_id,
            "points": points,
            "championship_position": int(standing.get("position", 20)),
            "form_score": round(form, 3),
            "circuit_score": round(circuit, 3),
            "championship_score": round(champ, 3),
            "dnf_risk": round(dnf_risk_val, 2),
        }

    win_probs = _softmax(driver_scores, temperature=0.4)
    predicted_order = _cascade_positions(win_probs, driver_scores)

    # Build full driver prediction list
    driver_predictions = []
    for pred in predicted_order:
        did = pred["driver_id"]
        meta = driver_meta.get(did, {})
        driver_predictions.append({
            **meta,
            "predicted_position": pred["predicted_position"],
            "win_probability": round(win_probs.get(did, 0) * 100, 1),
            "podium_probability": 0.0,  # filled below
            "confidence": pred["confidence"],
        })

    # Podium probability — proper estimate
    sorted_by_prob = sorted(win_probs.items(), key=lambda x: x[1], reverse=True)
    top3_ids = [x[0] for x in sorted_by_prob[:3]]
    top3_cumulative = sum(x[1] for x in sorted_by_prob[:3])

    for dp in driver_predictions:
        did = dp["driver_id"]
        raw_win = win_probs.get(did, 0)
        if did in top3_ids:
            dp["podium_probability"] = round(min(95, raw_win / max(top3_cumulative, 0.001) * 85 + 10), 1)
        else:
            dp["podium_probability"] = round(min(30, raw_win * 100 * 2.5), 1)

    # Key insights
    predicted_winner = driver_predictions[0]
    winner_meta = driver_meta.get(predicted_winner["driver_id"], {})
    champ_pos = winner_meta.get("championship_position", 99)

    winner_reasoning = []
    if winner_meta.get("form_score", 0) > 0.7:
        winner_reasoning.append("Strong recent form — scoring consistently in every race this season")
    if winner_meta.get("circuit_score", 0) > 0.5:
        winner_reasoning.append(f"Excellent circuit history at {circuit_name}")
    if champ_pos == 1:
        winner_reasoning.append("Championship leader carrying momentum into this round")
    elif champ_pos <= 3:
        winner_reasoning.append(f"P{champ_pos} in the championship, building points pressure")
    if not winner_reasoning:
        winner_reasoning.append(f"Best combined form and championship score heading into {next_race.get('raceName', 'this race')}")

    # Upset alert: any driver P6+ in standings with circuit_score > 0.4
    upset_alert = None
    for dp in driver_predictions[:5]:
        did = dp["driver_id"]
        meta = driver_meta.get(did, {})
        if meta.get("championship_position", 0) > 5 and meta.get("circuit_score", 0) > 0.4:
            upset_alert = {
                "driver_id": did,
                "code": meta.get("code", ""),
                "team_name": meta.get("team_name", ""),
                "predicted_position": dp["predicted_position"],
                "reason": f"P{meta['championship_position']} in standings but historically strong at {circuit_name}",
            }
            break

    # DNF flags
    dnf_flags = [
        {
            "driver_id": did,
            "code": driver_meta[did].get("code", ""),
            "dnf_risk": round(driver_meta[did].get("dnf_risk", 0) * 100),
            "team_name": driver_meta[did].get("team_name", ""),
        }
        for did in driver_scores
        if driver_meta[did].get("dnf_risk", 0) >= 0.4
    ]

    tyre_info = TYRE_STRATEGY.get(circuit_type, TYRE_STRATEGY["mixed"])

    # Build methodology note reflecting active weights
    used_weights = weights
    methodology_note = (
        f"Predictions are AI-generated estimates based on: "
        f"{round(used_weights['recent_form']*100)}% recent race form (last 5 races, exponentially weighted), "
        f"{round(used_weights['championship_pts']*100)}% current championship standing, "
        f"{round(used_weights['circuit_history']*100)}% historical circuit performance, "
        f"{round(used_weights['constructor']*100)}% constructor circuit affinity. "
        "Not guaranteed outcomes — weather, incidents, and strategy decisions can change everything."
    )

    return {
        "race": {
            "round": next_race.get("round"),
            "name": next_race.get("raceName", ""),
            "circuit_id": circuit_id,
            "circuit_name": circuit_name,
            "circuit_type": circuit_type,
            "date": next_race.get("date"),
            "country": next_race.get("Circuit", {}).get("Location", {}).get("country", ""),
        },
        "predicted_winner": {
            "driver_id": predicted_winner["driver_id"],
            "code": predicted_winner.get("code", ""),
            "given_name": predicted_winner.get("given_name", ""),
            "family_name": predicted_winner.get("family_name", ""),
            "team_name": predicted_winner.get("team_name", ""),
            "win_probability": predicted_winner["win_probability"],
            "reasoning": winner_reasoning,
        },
        "drivers": driver_predictions,
        "upset_alert": upset_alert,
        "dnf_flags": dnf_flags,
        "tyre_strategy": {
            "recommendation": tyre_info["primary"],
            "note": tyre_info["note"],
            "expected_compounds": tyre_info["compounds"],
        },
        "methodology_note": methodology_note,
    }


async def build_llm_analysis(
    client: httpx.AsyncClient,
    circuit_id: str,
    ml_result: dict,
) -> dict:
    """
    Generate an AI narrative analysis of the race prediction.
    If ANTHROPIC_API_KEY is set, calls the Claude API.
    Otherwise returns a plausible simulation derived from ml_result.
    """
    from config import ANTHROPIC_API_KEY

    circuit_type = ml_result.get("race", {}).get("circuit_type", "mixed")
    circuit_name = ml_result.get("race", {}).get("circuit_name", circuit_id)
    drivers = ml_result.get("drivers", [])
    top3 = drivers[:3]

    winner = top3[0] if top3 else {}
    driver2 = top3[1] if len(top3) > 1 else {}
    driver3 = top3[2] if len(top3) > 2 else {}

    winner_name = f"{winner.get('given_name', '')} {winner.get('family_name', '')}".strip() or winner.get("code", "TBD")
    d2_name = f"{driver2.get('given_name', '')} {driver2.get('family_name', '')}".strip() or driver2.get("code", "")
    d3_name = f"{driver3.get('given_name', '')} {driver3.get('family_name', '')}".strip() or driver3.get("code", "")

    win_pct = winner.get("win_probability", 0)
    podiums = winner.get("podium_probability", 0)
    d2_podiums = driver2.get("podium_probability", 0)

    upset = ml_result.get("upset_alert")
    upset_risk_str = (
        f"{upset['code']} ({upset['team_name']}) — {upset['reason']}"
        if upset
        else "No significant upset candidates identified from current data."
    )

    key_factors = [
        f"Recent form advantage for {winner_name} ({round(winner.get('form_score', 0) * 100)}% form rating)",
        f"{circuit_type.replace('_', ' ').title()} circuit characteristics favour {winner.get('team_name', 'their constructor')}",
        f"Championship pressure: {d2_name} must respond to {winner_name}'s current momentum",
    ]

    def _confidence_from_pct(pct: float) -> str:
        if pct >= 35:
            return "High"
        if pct >= 20:
            return "Medium"
        return "Low"

    simulated_result = {
        "winner_prediction": winner_name,
        "top3": [winner_name, d2_name, d3_name],
        "analysis_narrative": (
            f"Based on recent form at {circuit_type.replace('_', ' ')} circuits, {winner_name} leads the field "
            f"with {win_pct}% win probability. {d2_name} presents the strongest challenge given their "
            f"{d2_podiums}% podium probability this season. {d3_name} completes a competitive top three."
        ),
        "key_factors": key_factors,
        "upset_risk": upset_risk_str,
        "confidence": _confidence_from_pct(win_pct),
        "is_simulated": True,
    }

    if not ANTHROPIC_API_KEY:
        return simulated_result

    # Real Anthropic API call
    prompt = (
        f"You are an expert F1 race analyst. Analyse this race prediction data and return ONLY valid JSON "
        f"(no markdown, no code blocks) with exactly these keys:\n"
        f"winner_prediction (string), top3 (array of 3 strings), analysis_narrative (2-3 sentence string), "
        f"key_factors (array of 3 strings), upset_risk (string), confidence (one of: High, Medium, Low).\n\n"
        f"Race: {circuit_name} ({circuit_type} circuit)\n"
        f"ML Predicted Winner: {winner_name} ({win_pct}% win probability)\n"
        f"Top 3 by ML: {winner_name}, {d2_name}, {d3_name}\n"
        f"Upset alert: {upset_risk_str}\n"
        f"DNF risk drivers: {[f.get('code') for f in ml_result.get('dnf_flags', [])]}\n"
        f"Tyre strategy: {ml_result.get('tyre_strategy', {}).get('note', '')}"
    )

    try:
        response = await client.post(
            "https://api.anthropic.com/v1/messages",
            headers={
                "x-api-key": ANTHROPIC_API_KEY,
                "anthropic-version": "2023-06-01",
                "content-type": "application/json",
            },
            json={
                "model": "claude-haiku-4-5-20251001",
                "max_tokens": 800,
                "messages": [{"role": "user", "content": prompt}],
            },
            timeout=20.0,
        )
        response.raise_for_status()
        data = response.json()
        text = data["content"][0]["text"].strip()
        # Strip markdown code fences if present (```json ... ``` or ``` ... ```)
        if text.startswith("```"):
            text = text.split("```", 2)[1]          # drop opening fence + language tag
            if text.startswith("json"):
                text = text[4:]                      # drop "json" label
            text = text.rsplit("```", 1)[0].strip()  # drop closing fence
        parsed = json.loads(text)
        parsed["is_simulated"] = False
        return parsed
    except Exception:
        # Fallback to simulation on any error
        return simulated_result
