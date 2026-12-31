"""Deterministic, explainable potential-match scoring between lost and found items."""
import re

from app.models.entities import Item

MATCH_THRESHOLD = 60


def _tokenize(text: str) -> set[str]:
    return {word for word in re.findall(r"[a-z0-9]+", text.lower()) if len(word) > 2}


def compute_match_score(lost_item: Item, found_item: Item) -> dict:
    lost_words = _tokenize(lost_item.name)
    found_words = _tokenize(found_item.name)
    overlap = len(lost_words & found_words) / max(len(lost_words), len(found_words), 1)

    score = round(overlap * 40)
    reasons: list[str] = []

    if score > 0:
        reasons.append("Similar item name")
    if lost_item.category.strip().lower() == found_item.category.strip().lower():
        score += 30
        reasons.append("Same category")
    if lost_item.location.strip().lower() == found_item.location.strip().lower():
        score += 20
        reasons.append("Same location")
    if abs((lost_item.event_date - found_item.event_date).days) <= 3:
        score += 10
        reasons.append("Reported within 3 days")

    return {"score": score, "reasons": reasons, "label": "Potential match"}
