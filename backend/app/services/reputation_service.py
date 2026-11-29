import json
from functools import lru_cache
from pathlib import Path
from typing import Any

REPUTATION_FILE = Path(__file__).resolve().parent.parent / "data" / "reputation.json"


@lru_cache
def load_reputation_db() -> dict[str, dict[str, dict[str, str]]]:
    """Load the mock scam reputation dataset from JSON."""
    with REPUTATION_FILE.open("r", encoding="utf-8") as handle:
        return json.load(handle)


def check_reputation(query: str) -> dict[str, Any]:
    """Check whether a text, phone number, UPI ID, or URL matches known scam indicators."""
    normalized = query.strip().lower()
    if not normalized:
        return {"matched": False, "matches": []}

    db = load_reputation_db()
    section_map = (("phones", "phone"), ("upis", "upi"), ("urls", "url"))
    matches: list[dict[str, str]] = []

    for section_key, entity_type in section_map:
        for indicator, details in db.get(section_key, {}).items():
            if indicator.lower() in normalized:
                matches.append(
                    {
                        "entity_type": entity_type,
                        "indicator": indicator,
                        "category": details["category"],
                        "risk_hint": details["risk_hint"],
                        "notes": details["notes"],
                    }
                )

    if not matches:
        return {"matched": False, "matches": []}

    primary = matches[0]
    return {
        "matched": True,
        "entity_type": primary["entity_type"],
        "indicator": primary["indicator"],
        "category": primary["category"],
        "risk_hint": primary["risk_hint"],
        "notes": primary["notes"],
        "matches": matches,
    }
